import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

import axios from 'axios';

import { BulkMediaItem, MediaEditData } from '../../../domain/entities/BulkContent';
import { ICachePort } from '../../../domain/ports/ICachePort';
import { ICloudinaryAdapter } from '../../../infrastructure/adapters/storage/CloudinaryAdapter';
import { ILogger } from '../../../domain/ports/ILogger';
import { ImageEditData, VideoEditData } from '../../../domain/ports/IMediaEditPort';
import { IMediaUseCase } from '../../use-cases/media/MediaUseCase';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';

export interface PlatformSpecificConfig {
  media: any[];
  title: string;
  content?: string;
  scheduledTime?: Date;
  isDraft: boolean;
  editData?: MediaEditData;
  firstComment?: string;
  options?: any;
}

/**
 * BulkMediaProcessor
 *
 * Responsibilities:
 * - Process and upload media with edit data
 * - Cache processed media to avoid duplicate uploads
 * - Generate cache keys from file hash + edit data
 * - Handle both local files and remote URLs
 * - Delegate actual editing and upload to MediaUseCase
 *
 * Extracted from BulkCreateUseCase (Phase 3.2)
 */
export class BulkMediaProcessor {
  private readonly mediaCache: Map<string, any> = new Map();
  private readonly pendingUploads: Map<string, Promise<any>> = new Map();
  private readonly urlFingerprintCache: Map<string, { value: string; expires: number }> = new Map();
  private readonly MAX_CONCURRENT_UPLOADS = 3;

  constructor(
    private readonly mediaUseCase: IMediaUseCase,
    private readonly cloudinaryAdapter: ICloudinaryAdapter | null,
    private readonly cache: ICachePort,
    private readonly logger: ILogger
  ) {}

  /**
   * Process and upload media with edit data
   * Delegates to MediaUseCase to avoid duplication
   *
   * OPTIMIZED Flow with CACHING:
   * - Same file + same editData = REUSE processed URL (avoid re-upload)
   * - Cache key = hash(filePath/URL + editData)
   * - Example: 1 file posted to 3 platforms → process 1 time, reuse 3 times
   *
   * Cases:
   * - file:// path + edit → edit BEFORE, upload 1 time, cache result
   * - file:// path + no edit → upload directly, cache result
   * - http(s):// URL + edit → download, edit, upload, cache result
   * - http(s):// URL + no edit → use URL directly (no cache needed)
   */
  public async processAndUploadMedia(
    mediaItems: any[],
    userId: string,
    editData?: MediaEditData,
    onProgress?: (current: number, total: number, message?: string) => Promise<void>,
    requestId?: string
  ): Promise<any[]> {
    const uploadedUrls: string[] = [];
    const results: any[] = [];

    try {
      // Phase 1: Collect cached results and prepare upload promises
      const uploadPromises: Promise<any>[] = [];
      const uploadIndices: number[] = []; // Track which indices need uploading

      for (let index = 0; index < mediaItems.length; index++) {
        const m = mediaItems[index];
        const cacheKey = await this.generateMediaCacheKey(m.url, m.editData || editData);

        // Check memory cache first
        if (this.mediaCache.has(cacheKey)) {
          const cached = this.mediaCache.get(cacheKey);
          this.logger.info('[BulkMediaProcessor] Using memory cache', {
            metadata: { index, cacheKey: cacheKey.substring(0, 50), cachedUrl: cached.url?.substring(0, 80) }
          });
          results[index] = cached;
          continue;
        }

        // Check pending uploads (another request is uploading the same media)
        if (this.pendingUploads.has(cacheKey)) {
          try {
            const pending = await this.pendingUploads.get(cacheKey);
            this.logger.info('[BulkMediaProcessor] Using pending upload', {
              metadata: { index, cacheKey: cacheKey.substring(0, 50), pendingUrl: pending.url?.substring(0, 80) }
            });
            results[index] = pending;
            continue;
          } catch (error) {
            this.pendingUploads.delete(cacheKey);
          }
        }

        // Check persistent cache
        const persistentCacheKey = `media_store:${ cacheKey } `;
        const cachedResult = await this.cache.get<any>(persistentCacheKey);
        if (cachedResult) {
          this.mediaCache.set(cacheKey, cachedResult);
          this.logger.info('[BulkMediaProcessor] Using persistent cache', {
            metadata: { index, cacheKey: cacheKey.substring(0, 50), cachedUrl: cachedResult.url?.substring(0, 80) }
          });
          results[index] = cachedResult;
          continue;
        }

        // Need to upload - prepare promise
        const uploadPromise = this.processSingleMediaItem(m, userId, editData, cacheKey, persistentCacheKey, uploadedUrls, requestId);
        uploadPromises.push(uploadPromise);
        uploadIndices.push(index);
      }

      // Phase 2: Execute uploads in batches to prevent overwhelming the system
      if (uploadPromises.length > 0) {
        if (onProgress) {
          await onProgress(0, mediaItems.length, `Starting batched upload of ${ uploadPromises.length } media items`);
        }

        // Process uploads in batches of MAX_CONCURRENT_UPLOADS
        const uploadResults: any[] = [];
        for (let i = 0; i < uploadPromises.length; i += this.MAX_CONCURRENT_UPLOADS) {
          const batch = uploadPromises.slice(i, i + this.MAX_CONCURRENT_UPLOADS);
          const batchResults = await Promise.all(batch);
          uploadResults.push(...batchResults);

          if (onProgress) {
            const processedCount = Math.min(i + this.MAX_CONCURRENT_UPLOADS, uploadPromises.length);
            await onProgress(processedCount, mediaItems.length, `Processed ${ processedCount }/${uploadPromises.length} media items`);
          }
        }

// Phase 3: Place results in correct positions
uploadIndices.forEach((resultIndex, promiseIndex) => {
  results[resultIndex] = uploadResults[promiseIndex];
});

if (onProgress) {
  await onProgress(mediaItems.length, mediaItems.length, `All ${uploadPromises.length} media items processed successfully`);
}
      }

    } catch (error) {
  // Cleanup uploaded media on partial failure
  if (uploadedUrls.length > 0) {
    this.logger.warn('[BulkMediaProcessor] Partial failure detected, cleaning up uploaded media', {
      metadata: { uploadedCount: uploadedUrls.length, error: (error as Error).message },
    });
    await this.cleanupUploadedUrls(uploadedUrls);
  }
  throw error;
}

return results;
  }

  /**
   * Process a single media item (extracted for parallelization)
   */
  private async processSingleMediaItem(
  m: any,
  userId: string,
  editData: MediaEditData | undefined,
  cacheKey: string,
  persistentCacheKey: string,
  uploadedUrls: string[],
  requestId ?: string
): Promise < any > {
  // Set pending upload to prevent duplicate processing
  const uploadPromise = (async () => {
    try {
      const isLocalFile = m.url.startsWith('file://');
      const isHttpUrl = m.url.startsWith('http://') || m.url.startsWith('https://');
      const hasEditData = m.editData || editData;
      const mediaType = m.type === 'video' ? 'video' : 'image';

      // ✅ DEBUG: Log media URL type before processing
      this.logger.info('[BulkMediaProcessor] Processing media item', {
        metadata: {
          url: m.url?.substring(0, 80),
          isLocalFile,
          isHttpUrl,
          hasFilePath: !!m.url_filePath,
          filePath: m.url_filePath?.substring(0, 80),
          hasEditData: !!hasEditData,
        },
      });

      if (isLocalFile && hasEditData) {
        const filePath = m.url_filePath || m.url.replace('file://', '');
        let fileSize: number;
        try {
          fileSize = fs.statSync(filePath).size;
        } catch (statError) {
          this.logger.warn('[BulkMediaProcessor] File already deleted, skipping', {
            metadata: { filePath, error: (statError as Error).message },
          });
          throw new DomainError({
            code: ErrorCode.INTERNAL_ERROR,
            severity: ErrorSeverity.MEDIUM,
            safeMessage: `File not found (already processed by cache): ${filePath}`,
            context: {
              requestId: requestId || '',
              businessId: userId,
              platform: 'bulk',
              action: 'process_media',
              metadata: { filePath, reason: 'already_processed_by_cache' },
            },
            isRecoverable: true,
          });
        }

        try {
          const editOptions = this.convertToEditOptions(hasEditData, mediaType);
          const result = await this.mediaUseCase.upload(
            userId,
            {
              filename: path.basename(filePath),
              originalName: path.basename(filePath),
              mimeType:
                m.url_mimeType || (mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
              size: fileSize,
              path: filePath,
            },
            editOptions
          );

          this.logger.info(
            '[BulkMediaProcessor] Local file with edit uploaded successfully',
            {
              metadata: {
                userId,
                filePath: filePath.substring(0, 80),
                resultUrl: result.url.substring(0, 80),
              },
            }
          );
          uploadedUrls.push(result.url); // Track for cleanup
          return { ...m, url: result.url, editData: undefined };
        } catch (err) {
          // Error handled by wrapper
          throw err;
        }
      }

      if (isLocalFile && !hasEditData) {
        const filePath = m.url_filePath || m.url.replace('file://', '');
        let fileSize: number;
        try {
          fileSize = fs.statSync(filePath).size;
        } catch (statError) {
          this.logger.warn('[BulkMediaProcessor] File already deleted, skipping', {
            metadata: { filePath, error: (statError as Error).message },
          });
          throw new DomainError({
            code: ErrorCode.INTERNAL_ERROR,
            severity: ErrorSeverity.MEDIUM,
            safeMessage: `File not found (already processed by cache): ${filePath}`,
            context: {
              requestId: requestId || '',
              businessId: userId,
              platform: 'bulk',
              action: 'process_media',
              metadata: { filePath, reason: 'already_processed_by_cache', hasEditData: false },
            },
            isRecoverable: true,
          });
        }

        try {
          const result = await this.mediaUseCase.upload(userId, {
            filename: path.basename(filePath),
            originalName: path.basename(filePath),
            mimeType: m.url_mimeType || (mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
            size: fileSize,
            path: filePath,
          });

          this.logger.info('[BulkMediaProcessor] Local file uploaded successfully', {
            metadata: {
              userId,
              filePath: filePath.substring(0, 80),
              resultUrl: result.url.substring(0, 80),
            },
          });
          uploadedUrls.push(result.url); // Track for cleanup
          return { ...m, url: result.url };
        } catch (err) {
          throw err;
        }
      }

      if (isHttpUrl && hasEditData) {
        const editOptions = this.convertToEditOptions(hasEditData, mediaType);
        const result = await this.mediaUseCase.uploadFromUrl(
          userId,
          m.url,
          mediaType,
          editOptions
        );
        this.logger.info('[BulkMediaProcessor] HTTP URL with edit uploaded successfully', {
          metadata: {
            userId,
            originalUrl: m.url.substring(0, 80),
            resultUrl: result.url.substring(0, 80),
          },
        });
        uploadedUrls.push(result.url); // Track for cleanup
        return { ...m, url: result.url, editData: undefined };
      }

      // HTTP URL without edit - return as-is
      return m;

    } catch (error) {
      this.logger.error('Media processing failed', {
        metadata: { url: m.url, error: (error as Error).message },
      });
      throw new DomainError({
        code: ErrorCode.INTERNAL_ERROR,
        severity: ErrorSeverity.HIGH,
        safeMessage: `Media upload failed for ${m.url}: ${(error as Error).message}`,
        context: {
          requestId: requestId || '',
          businessId: userId,
          platform: 'bulk',
          action: 'process_media',
          metadata: { mediaUrl: m.url, originalError: (error as Error).message },
        },
        isRecoverable: false,
        causedBy: error as Error,
      });
    }
  })();

  this.pendingUploads.set(cacheKey, uploadPromise);
  const result = await uploadPromise;

  // Update caches after successful processing
  this.mediaCache.set(cacheKey, result);
  await this.cache.set(persistentCacheKey, result, 24 * 3600 * 1000); // 24h TTL
  this.pendingUploads.delete(cacheKey);

  return result;
}

  /**
   * Generate unique cache key for media
   * Key = hash(file content or URL fingerprint + editData)
   *
   * For local files: hash file chunks (optimized for large files)
   * For URLs: use HEAD request to get size + etag (cached for 60s)
   */
  public async generateMediaCacheKey(url: string, editData ?: MediaEditData): Promise < string > {
  let fileFingerprint = url;
  if(url.startsWith('file://')) {
  const filePath = url.replace('file://', '');
  try {
    fileFingerprint = await this.calculateFileHash(filePath);
  } catch (e) {
    this.logger.warn('Failed to hash file, using path as cache key', {
      metadata: { path: filePath, error: (e as Error).message },
    });
  }
} else if (url.startsWith('http://') || url.startsWith('https://')) {
  const now = Date.now();
  const cached = this.urlFingerprintCache.get(url);
  if (cached && cached.expires > now) {
    fileFingerprint = cached.value;
  } else {
    try {
      const response = await axios.head(url, { timeout: 5000 });
      const size = response.headers['content-length'] || '0';
      const etag = response.headers['etag'] || '';
      fileFingerprint = `${url}:${size}:${etag}`;
      this.urlFingerprintCache.set(url, { value: fileFingerprint, expires: now + 60000 });
    } catch (e) {
      fileFingerprint = url;
    }
  }
}

if (!editData) {
  return `media:${fileFingerprint}`;
}

const isVideo = url.match(/\.(mp4|mov|avi|webm)$/i);
const mediaType = isVideo ? 'video' : 'image';

const options = this.convertToEditOptions(editData, mediaType);
const editHash = JSON.stringify(options, Object.keys(options).sort());

return `media:${fileFingerprint}:edit:${editHash}`;
  }

  /**
   * Calculate SHA-256 hash
   * OPTIMIZED: For large files (> 2MB), only hash start, middle, and end chunks.
   * This prevents high CPU/IO usage for large videos while maintaining uniqueness.
   */
  public async calculateFileHash(filePath: string): Promise < string > {
  const stats = await fs.promises.stat(filePath);
  const fileSize = stats.size;
  const threshold = 2 * 1024 * 1024; // 2MB
  if(fileSize <= threshold) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (data) => hash.update(data));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', (err) => reject(err));
  });
}
const chunkSize = 16 * 1024; // 16KB
const fd = await fs.promises.open(filePath, 'r');
const buffer = Buffer.alloc(chunkSize);
const hash = crypto.createHash('sha256');

try {
  const positions = [
    0, // Start
    Math.floor(fileSize * 0.25), // 25%
    Math.floor(fileSize * 0.5), // 50%
    Math.floor(fileSize * 0.75), // 75%
    Math.max(0, fileSize - chunkSize), // End
  ];

  for (const pos of positions) {
    await fd.read(buffer, 0, chunkSize, pos);
    hash.update(buffer);
  }
  hash.update(fileSize.toString());

  return hash.digest('hex');
} finally {
  await fd.close();
}
  }

  /**
   * Convert MediaEditData to ImageEditData or VideoEditData
   */
  public convertToEditOptions(
  editData: MediaEditData,
  mediaType: 'image' | 'video'
): ImageEditData | VideoEditData {
  if (mediaType === 'video') {
    return {
      trimStart: editData.trimStart ?? editData.trim?.start ?? 0,
      trimEnd: editData.trimEnd ?? editData.trim?.end,
      volume: editData.volume ?? editData.audio?.volume ?? 100,
      isMuted: editData.isMuted ?? editData.audio?.muted ?? false,
    } as VideoEditData;
  }

  return {
    cropX: editData.cropX ?? editData.crop?.x,
    cropY: editData.cropY ?? editData.crop?.y,
    cropWidth: editData.cropWidth ?? editData.crop?.width,
    cropHeight: editData.cropHeight ?? editData.crop?.height,
    targetWidth: editData.targetWidth,
    targetHeight: editData.targetHeight,
    quality: editData.quality ?? 85,
  } as ImageEditData;
}

  /**
   * Cleanup local files after bulk processing is complete
   */
  public async cleanupLocalFiles(filePaths: string[]): Promise < void> {
  const uniquePaths = Array.from(new Set(filePaths));

  for(const filePath of uniquePaths) {
    if (!filePath) continue;

    try {
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
        this.logger.info('[BulkMediaProcessor] Cleaned up local file', {
          metadata: { filePath },
        });
      }
    } catch (err) {
      this.logger.warn('[BulkMediaProcessor] Failed to clean up file', {
        metadata: { filePath, error: (err as Error).message },
      });
    }
  }
}

  /**
   * Cleanup uploaded media URLs on partial failure
   */
  public async cleanupUploadedUrls(urls: string[]): Promise < void> {
  if(!this.cloudinaryAdapter) {
  this.logger.warn('[BulkMediaProcessor] Cloudinary adapter not configured, skipping cleanup', {});
  return;
}

const uniqueUrls = Array.from(new Set(urls));

for (const url of uniqueUrls) {
  if (!url) continue;

  try {
    // Extract publicId from Cloudinary URL
    // URL format: https://res.cloudinary.com/{cloud_name}/image/upload/v{version}/{publicId}.{format}
    const urlParts = url.split('/');
    const uploadIndex = urlParts.findIndex(part => part === 'upload');
    if (uploadIndex !== -1 && uploadIndex + 1 < urlParts.length) {
      const publicIdWithExt = urlParts.slice(uploadIndex + 1).join('/');
      const publicId = publicIdWithExt.split('.')[0]; // Remove extension

      await this.cloudinaryAdapter.delete(publicId);
      this.logger.info('[BulkMediaProcessor] Cleaned up uploaded media', {
        metadata: { url: url.substring(0, 80), publicId },
      });
    }
  } catch (err) {
    this.logger.warn('[BulkMediaProcessor] Failed to clean up uploaded media', {
      metadata: { url: url.substring(0, 80), error: (err as Error).message },
    });
  }
}
  }

  /**
   * Clear caches (should be called at the start of each bulk operation)
   */
  public clearCaches(): void {
  this.pendingUploads.clear();
  this.mediaCache.clear();
}
}
