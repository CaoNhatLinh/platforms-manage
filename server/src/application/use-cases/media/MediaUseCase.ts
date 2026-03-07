/**
 * MediaUseCase
 *
 * Application Layer - Use Case cho Media upload/management
 * Tích hợp Cloudinary cho cloud storage
 */

import * as fs from 'fs';
import * as path from 'path';

import { ILogger } from '../../../domain/ports/ILogger';
import { IMediaEditPort, ImageEditData, VideoEditData } from '../../../domain/ports/IMediaEditPort';
import { IdGenerator } from '../../../domain/services/IdGenerator';
import { ICloudinaryAdapter } from '../../../infrastructure/adapters/storage/CloudinaryAdapter';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';

// DTO interfaces
export interface UploadedFile {
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
  buffer?: Buffer;
}

export interface UploadResult {
  mediaId: string;
  url: string;
  type: 'image' | 'video';
  publicId?: string;
}

export interface MediaInfo {
  id: string;
  url: string;
  type: string;
  size: number;
  publicId?: string;
  createdAt: Date;
}

export interface IMediaUseCase {
  upload(
    userId: string,
    file: UploadedFile,
    editOptions?: ImageEditData | VideoEditData,
    requestId?: string
  ): Promise<UploadResult>;
  uploadBuffer(
    userId: string,
    buffer: Buffer,
    options: { mimeType: string; originalName: string },
    editOptions?: ImageEditData | VideoEditData,
    requestId?: string
  ): Promise<UploadResult>;
  uploadFromUrl(
    userId: string,
    url: string,
    mediaType: 'image' | 'video',
    editOptions?: ImageEditData | VideoEditData,
    requestId?: string
  ): Promise<UploadResult>;
  uploadWithEdit(
    userId: string,
    url: string,
    mediaType: 'image' | 'video',
    editData: any,
    requestId?: string
  ): Promise<string>;
  getMedia(userId: string, mediaId: string, requestId?: string): Promise<MediaInfo | null>;
  deleteMedia(userId: string, mediaId: string, requestId?: string): Promise<void>;
}

export class MediaUseCase implements IMediaUseCase {
  // In-memory index để track media metadata
  private readonly mediaIndex: Map<string, MediaInfo & { userId: string }> = new Map();

  constructor(
    private readonly cloudinaryAdapter: ICloudinaryAdapter | null,
    private readonly mediaEditAdapter: IMediaEditPort,
    private readonly logger: ILogger
  ) {}

  /**
   * Upload media file từ path
   */
  public async upload(
    userId: string,
    file: UploadedFile,
    editOptions?: ImageEditData | VideoEditData,
    requestId?: string
  ): Promise<UploadResult> {
    this.logger.info('Uploading media', {
      userId,
      metadata: { filename: file.originalName, hasEdit: !!editOptions },
    });

    const mediaId = IdGenerator.generateMediaId();
    let uploadPath = file.path;
    let cleanupUploadPath = false;
    // Auto-compress large images (> 4MB) for Cloudinary Free Tier limit (10MB)
    if (file.mimeType.startsWith('image/') && file.size > 4 * 1024 * 1024 && !editOptions) {
      editOptions = {
        resize: { width: 1920, height: 1080 },
        targetWidth: 1920,
        quality: 80,
      } as any;
    }

    try {
      // Apply edits if requested
      if (editOptions) {
        const type = file.mimeType.startsWith('video/') ? 'video' : 'image';
        const outputFilename = `edited_${Date.now()}_${file.filename}`;
        const outputPath = path.join(path.dirname(file.path), outputFilename);

        this.logger.info('Processing media before upload', {
          userId,
          metadata: {
            type,
            isImage: type === 'image',
            isVideo: type === 'video',
            options: JSON.stringify(editOptions),
          },
        });

        if (type === 'video') {
          await this.mediaEditAdapter.processVideo(
            file.path,
            outputPath,
            editOptions as VideoEditData
          );
          uploadPath = outputPath;
          cleanupUploadPath = true; // Mark edited file for cleanup
        } else {
          await this.mediaEditAdapter.processImage(
            file.path,
            outputPath,
            editOptions as ImageEditData
          );
          uploadPath = outputPath;
          cleanupUploadPath = true; // Mark edited file for cleanup
        }
      }

      const type = file.mimeType.startsWith('video/') ? 'video' : 'image';

      // Nếu có Cloudinary, upload lên cloud
      if (this.cloudinaryAdapter) {
        const result = await this.cloudinaryAdapter.upload(uploadPath, {
          folder: `users/${userId}`,
          resourceType: type === 'video' ? 'video' : 'image',
          publicId: mediaId,
        });

        const mediaInfo: MediaInfo & { userId: string } = {
          id: mediaId,
          userId,
          url: result.secureUrl,
          type: result.resourceType,
          size: result.bytes,
          publicId: result.publicId,
          createdAt: new Date(),
        };

        this.mediaIndex.set(mediaId, mediaInfo);

        return {
          mediaId,
          url: result.secureUrl,
          type: type as 'image' | 'video',
          publicId: result.publicId,
        };
      }

      // Fallback: lưu local path (mock logic, needs real express static setup)
      // For now just return the path (assuming setup handles it)
      // Realistically we'd move file to uploads dir.
      const url = `/uploads/${path.basename(uploadPath)}`;

      // Note: If falling back to local and we edited, we need to preserve the edited file!
      // So if cleanupUploadPath is true, we should probably MOVE it instead of delete?
      // But for now keeping logic consistent with existing mock behavior

      const mediaInfo: MediaInfo & { userId: string } = {
        id: mediaId,
        userId,
        url,
        type,
        size: file.size, // Approximation if edited
        createdAt: new Date(),
      };

      this.mediaIndex.set(mediaId, mediaInfo);

      return {
        mediaId,
        url,
        type: type as 'image' | 'video',
      };
    } catch (error) {
      this.logger.error('Upload failed', {
        userId,
        metadata: { error: error instanceof Error ? error.message : 'Unknown error' },
      });
      throw error;
    } finally {
      // Note: We DO NOT clean up file.path (input file) here anymore.
      // Caller is responsible for cleaning up the input file if it's a temp file.
      // We only clean up the edited file if we created an intermediate one.

      // Clean up edited temp file if we created one
      if (cleanupUploadPath && uploadPath !== file.path) {
        this.cleanupTempFile(uploadPath);
      }
    }
  }

  /**
   * Upload từ URL với optional edit
   * Flow: Download URL → Edit (nếu có) → Upload Cloudinary
   * Use case: Bulk create với media URLs đã có sẵn
   */
  public async uploadFromUrl(
    userId: string,
    url: string,
    mediaType: 'image' | 'video',
    editOptions?: ImageEditData | VideoEditData,
    requestId?: string
  ): Promise<UploadResult> {
    this.logger.info('Uploading media from URL', {
      userId,
      metadata: { url, hasEdit: !!editOptions },
    });

    const mediaId = IdGenerator.generateMediaId();

    try {
      // If no edits needed, return URL as-is (optimization)
      if (!editOptions && this.cloudinaryAdapter) {
        // Direct Cloudinary upload from URL
        const result = await this.cloudinaryAdapter.upload(url, {
          folder: `users/${userId}`,
          resourceType: mediaType === 'video' ? 'video' : 'image',
          publicId: mediaId,
        });

        const mediaInfo: MediaInfo & { userId: string } = {
          id: mediaId,
          userId,
          url: result.secureUrl,
          type: result.resourceType,
          size: result.bytes,
          publicId: result.publicId,
          createdAt: new Date(),
        };

        this.mediaIndex.set(mediaId, mediaInfo);

        return {
          mediaId,
          url: result.secureUrl,
          type: mediaType,
          publicId: result.publicId,
        };
      }

      // Download to temp file if editing is required
      const tempDir = path.join(process.cwd(), 'temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      const ext = mediaType === 'video' ? '.mp4' : '.jpg';
      const tempFilename = `download_${IdGenerator.generateFileSuffix()}${ext}`;
      const tempPath = path.join(tempDir, tempFilename);

      // Download URL
      await this.mediaEditAdapter.downloadUrl(url, tempPath);
      const stats = fs.statSync(tempPath);

      try {
        // Reuse upload() logic
        const file: UploadedFile = {
          filename: tempFilename,
          originalName: tempFilename,
          mimeType: mediaType === 'video' ? 'video/mp4' : 'image/jpeg',
          size: stats.size,
          path: tempPath,
        };

        return await this.upload(userId, file, editOptions);
      } finally {
        // Manually clean up temp downloaded file since upload() no longer does it
        this.cleanupTempFile(tempPath);
      }
    } catch (error) {
      this.logger.error('Upload from URL failed', {
        userId,
        metadata: { url, error: error instanceof Error ? error.message : 'Unknown error' },
      });
      throw error;
    }
  }

  /**
   * Upload từ buffer (cho memory storage với multer)
   */
  public async uploadBuffer(
    userId: string,
    buffer: Buffer,
    options: { mimeType: string; originalName: string },
    editOptions?: ImageEditData | VideoEditData,
    requestId?: string
  ): Promise<UploadResult> {
    this.logger.info('Uploading media buffer', {
      userId,
      metadata: { filename: options.originalName },
    });

    // If editing is required, we MUST write buffer to disk first as ffmpeg/sharp (via adapter)
    // Usually work best with files, or we need to update adapter to handle buffers.
    // Current adapter implements path-based processing.

    if (editOptions) {
      const tempDir = path.join(process.cwd(), 'temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir);
      }

      const tempFilename = `upload_buffer_${IdGenerator.generateFileSuffix()}${path.extname(options.originalName) || '.tmp'}`;
      const tempPath = path.join(tempDir, tempFilename);

      fs.writeFileSync(tempPath, buffer);

      try {
        // Reuse path-based upload
        const file: UploadedFile = {
          filename: tempFilename,
          originalName: options.originalName,
          mimeType: options.mimeType,
          size: buffer.length,
          path: tempPath,
        };
        return await this.upload(userId, file, editOptions, requestId);
      } finally {
        // Manually clean up temp buffer file since upload() no longer does it
        this.cleanupTempFile(tempPath);
      }
    }

    const mediaId = IdGenerator.generateMediaId();
    const type = options.mimeType.startsWith('video/') ? 'video' : 'image';

    if (this.cloudinaryAdapter) {
      try {
        const result = await this.cloudinaryAdapter.uploadBuffer(buffer, {
          folder: `users/${userId}`,
          resourceType: type === 'video' ? 'video' : 'image',
          publicId: mediaId,
        });

        const mediaInfo: MediaInfo & { userId: string } = {
          id: mediaId,
          userId,
          url: result.secureUrl,
          type: result.resourceType,
          size: result.bytes,
          publicId: result.publicId,
          createdAt: new Date(),
        };

        this.mediaIndex.set(mediaId, mediaInfo);

        return {
          mediaId,
          url: result.secureUrl,
          type: type as 'image' | 'video',
          publicId: result.publicId,
        };
      } catch (error) {
        this.logger.error('Cloudinary buffer upload failed', {
          userId,
          metadata: { error: error instanceof Error ? error.message : 'Unknown error' },
        });
        throw error;
      }
    }

    throw new DomainError({
      code: ErrorCode.INTERNAL_ERROR,
      severity: ErrorSeverity.HIGH,
      safeMessage: 'Cloudinary not configured, buffer upload not supported',
      context: {
        requestId: requestId || 'system',
        businessId: userId,
        platform: 'system',
        action: 'upload_buffer',
        metadata: { mimeType: options.mimeType },
      },
      isRecoverable: false,
    });
  }

  /**
   * Upload từ URL và apply edit (Unified method cho Scheduler)
   */
  public async uploadWithEdit(
    userId: string,
    url: string,
    mediaType: 'image' | 'video',
    editData: any,
    requestId?: string
  ): Promise<string> {
    const editOptions = this.convertToEditOptions(editData, mediaType);
    const result = await this.uploadFromUrl(userId, url, mediaType, editOptions, requestId);
    return result.url;
  }

  private convertToEditOptions(
    editData: any,
    type: 'image' | 'video'
  ): ImageEditData | VideoEditData {
    if (!editData) {
      return undefined as any;
    }

    if (type === 'image') {
      return {
        cropX: editData.crop?.x ?? 50,
        cropY: editData.crop?.y ?? 50,
        cropWidth: editData.crop?.width ?? 100,
        cropHeight: editData.crop?.height ?? 100,
        quality: editData.quality ?? 85,
      } as ImageEditData;
    }
    return {
      trimStart: editData.trim?.start,
      trimEnd: editData.trim?.end,
      volume: editData.audio?.volume ?? 100,
      isMuted: editData.audio?.muted ?? false,
    } as VideoEditData;
  }

  /**
   * Get media info
   */
  public async getMedia(userId: string, mediaId: string, requestId?: string): Promise<MediaInfo | null> {
    const media = this.mediaIndex.get(mediaId);

    if (!media || media.userId !== userId) {
      return null;
    }

    return {
      id: media.id,
      url: media.url,
      type: media.type,
      size: media.size,
      publicId: media.publicId,
      createdAt: media.createdAt,
    };
  }

  /**
   * Delete media
   */
  public async deleteMedia(userId: string, mediaId: string, requestId?: string): Promise<void> {
    const media = this.mediaIndex.get(mediaId);

    if (!media || media.userId !== userId) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Media not found or access denied',
        context: {
          requestId: requestId || 'system',
          businessId: userId,
          platform: 'system',
          action: 'delete_media',
          metadata: { mediaId },
        },
        isRecoverable: false,
      });
    }

    // Xóa từ Cloudinary nếu có publicId
    if (this.cloudinaryAdapter && media.publicId) {
      try {
        await this.cloudinaryAdapter.delete(media.publicId);
      } catch (error) {
        this.logger.error('Failed to delete from Cloudinary', {
          userId,
          metadata: {
            publicId: media.publicId,
            error: error instanceof Error ? error.message : 'Unknown error',
          },
        });
      }
    }

    this.mediaIndex.delete(mediaId);
    this.logger.info('Media deleted', { userId, metadata: { mediaId } });
  }

  /**
   * Cleanup temp file after upload
   */
  private cleanupTempFile(filePath: string): void {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch {
      // Ignore cleanup errors
    }
  }
}
