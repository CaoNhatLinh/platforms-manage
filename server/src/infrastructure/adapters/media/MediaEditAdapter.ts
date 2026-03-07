/**
 * MediaEditAdapter
 *
 * Infrastructure Layer - Implementation c?a IMediaEditPort
 * S? d?ng FFmpeg cho video v� Sharp cho image processing
 */

import { exec } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';

import { ILogger } from '@domain/ports/ILogger';
import { DomainError, ErrorCode, ErrorSeverity } from '@domain/errors/DomainError';
import {
  IMediaEditPort,
  VideoEditData,
  ImageEditData,
  MediaEditResult,
  MediaEditDataUnified,
} from '@domain/ports/IMediaEditPort';
import sharp from 'sharp';

const execAsync = promisify(exec);
let FFMPEG_PATH = 'ffmpeg';
try {
  const ffmpegStatic = require('ffmpeg-static');
  if (ffmpegStatic) {
    FFMPEG_PATH = ffmpegStatic;
  }
} catch {}

export class MediaEditAdapter implements IMediaEditPort {
  private readonly FFMPEG_TIMEOUT = 120000; // 2 ph�t timeout cho video processing

  constructor(private readonly logger: ILogger) {}

  /**
   * X? l� video v?i FFmpeg
   */
  public async processVideo(
    inputPath: string,
    outputPath: string,
    editData: VideoEditData
  ): Promise<MediaEditResult> {
    const startTime = Date.now();

    this.logger.info('Processing video', {
      requestId: '',
      businessId: '',
      platform: 'media',
      action: 'processVideo',
      metadata: { inputPath, editData: JSON.stringify(editData) },
    });

    const { trimStart, trimEnd, volume, isMuted } = editData;
    this.logger.info(
      `FFmpeg Params: Trim [${trimStart} - ${trimEnd}], Vol: ${volume}, Mute: ${isMuted}`,
      {
        action: 'DEBUG_FFMPEG',
        metadata: { trimStart, trimEnd, volume, isMuted },
      }
    );
    let cmd = `"${FFMPEG_PATH}" -y -i "${inputPath}"`;
    if (trimStart !== undefined) {
      cmd += ` -ss ${trimStart}`;
    }
    if (trimEnd !== undefined) {
      const start = trimStart !== undefined ? trimStart : 0;
      const duration = trimEnd - start;
      if (duration > 0) {
        cmd += ` -t ${duration}`;
      }
    }
    if (isMuted) {
      cmd += ' -an';
    } else if (volume !== undefined && volume !== 100) {
      const vol = volume / 100;
      cmd += ` -filter:a volume=${vol}`;
    }
    cmd += ' -c:v libx264 -preset ultrafast -crf 23';
    if (!isMuted) {
      cmd += ' -c:a aac -b:a 128k -ar 44100';
    }

    cmd += ` "${outputPath}"`;

    this.logger.info('Executing FFmpeg Command', {
      action: 'DEBUG_FFMPEG_CMD',
      metadata: { command: cmd },
    });

    try {
      const { stdout, stderr } = await execAsync(cmd, {
        timeout: this.FFMPEG_TIMEOUT,
        maxBuffer: 1024 * 1024 * 10, // 10MB
      });
      if (stderr) {
        const logContent = stderr.length > 2000 ? stderr.substring(stderr.length - 2000) : stderr;
        this.logger.debug('FFmpeg Output', {
          action: 'DEBUG_FFMPEG_STDERR',
          metadata: { stderr: logContent },
        });
      }

      const stats = fs.statSync(outputPath);
      const processingTime = Date.now() - startTime;

      this.logger.info('Video processed successfully', {
        requestId: '',
        businessId: '',
        platform: 'media',
        action: 'processVideo',
        metadata: { outputSize: stats.size, processingTime },
      });

      return {
        outputPath,
        size: stats.size,
        processingTime,
      };
    } catch (error) {
      this.logger.error(
        'Video processing failed',
        {
          requestId: '',
          businessId: '',
          platform: 'media',
          action: 'processVideo',
          metadata: { error: error instanceof Error ? error.message : String(error) },
        },
        error instanceof Error ? error : new Error(String(error))
      );

      throw new DomainError({
        code: ErrorCode.PLATFORM_ERROR,
        severity: ErrorSeverity.HIGH,
        safeMessage: `Video processing failed: ${error instanceof Error ? error.message : String(error)}`,
        context: { requestId: '', businessId: 'system', platform: 'media', action: 'process_video' },
        isRecoverable: true,
      });
    }
  }

  /**
   * X? l� image v?i Sharp
   */
  public async processImage(
    inputPath: string,
    outputPath: string,
    editData: ImageEditData
  ): Promise<MediaEditResult> {
    const startTime = Date.now();

    this.logger.info('Processing image', {
      requestId: '',
      businessId: '',
      platform: 'media',
      action: 'processImage',
      metadata: { inputPath, editData },
    });

    try {
      let pipeline = sharp(inputPath);
      const metadata = await pipeline.metadata();

      const imgWidth = metadata.width || 0;
      const imgHeight = metadata.height || 0;
      const { cropX, cropY, cropWidth, cropHeight } = editData;

      if (cropWidth > 0 && cropWidth < 100 && cropHeight > 0 && cropHeight < 100) {
        const halfW = cropWidth / 2;
        const halfH = cropHeight / 2;

        const left = Math.round(((cropX - halfW) / 100) * imgWidth);
        const top = Math.round(((cropY - halfH) / 100) * imgHeight);
        const width = Math.round((cropWidth / 100) * imgWidth);
        const height = Math.round((cropHeight / 100) * imgHeight);
        const safeLeft = Math.max(0, Math.min(left, imgWidth - 1));
        const safeTop = Math.max(0, Math.min(top, imgHeight - 1));
        const safeWidth = Math.min(width, imgWidth - safeLeft);
        const safeHeight = Math.min(height, imgHeight - safeTop);

        if (safeWidth > 0 && safeHeight > 0) {
          pipeline = pipeline.extract({
            left: safeLeft,
            top: safeTop,
            width: safeWidth,
            height: safeHeight,
          });
        }
      }
      if (editData.targetWidth || editData.targetHeight) {
        pipeline = pipeline.resize(editData.targetWidth, editData.targetHeight, {
          fit: 'inside',
          withoutEnlargement: true,
        });
      }
      const ext = path.extname(outputPath).toLowerCase();
      const quality = editData.quality || 85;

      if (ext === '.png') {
        pipeline = pipeline.png({ quality });
      } else if (ext === '.webp') {
        pipeline = pipeline.webp({ quality });
      } else {
        pipeline = pipeline.jpeg({ quality, mozjpeg: true });
      }

      await pipeline.toFile(outputPath);

      const stats = fs.statSync(outputPath);
      const processingTime = Date.now() - startTime;

      this.logger.info('Image processed successfully', {
        requestId: '',
        businessId: '',
        platform: 'media',
        action: 'processImage',
        metadata: { outputSize: stats.size, processingTime },
      });

      return {
        outputPath,
        size: stats.size,
        processingTime,
      };
    } catch (error) {
      this.logger.error(
        'Image processing failed',
        {
          requestId: '',
          businessId: '',
          platform: 'media',
          action: 'processImage',
          metadata: { error: error instanceof Error ? error.message : String(error) },
        },
        error instanceof Error ? error : new Error(String(error))
      );

      throw new DomainError({
        code: ErrorCode.PLATFORM_ERROR,
        severity: ErrorSeverity.HIGH,
        safeMessage: `Image processing failed: ${error instanceof Error ? error.message : String(error)}`,
        context: { requestId: '', businessId: 'system', platform: 'media', action: 'process_image' },
        isRecoverable: true,
      });
    }
  }

  /**
   * Download URL v? temp file
   */
  public async downloadUrl(url: string, outputPath: string): Promise<string> {
    this.logger.info('Downloading URL', {
      requestId: '',
      businessId: '',
      platform: 'media',
      action: 'downloadUrl',
      metadata: { url: url.substring(0, 100) },
    });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 seconds timeout

    try {
      const response = await fetch(url, { signal: controller.signal });

      if (!response.ok) {
        throw new DomainError({
          code: ErrorCode.PLATFORM_ERROR,
          severity: ErrorSeverity.HIGH,
          safeMessage: `Failed to download media from URL: ${response.statusText}`,
          context: {
            requestId: '',
            businessId: '',
            platform: 'media',
            action: 'downloadUrl',
            metadata: { url: url.substring(0, 100), statusCode: response.status },
            originalError: response.statusText,
          },
          isRecoverable: false,
        });
      }

      const buffer = await response.arrayBuffer();
      await fs.promises.writeFile(outputPath, Buffer.from(buffer));

      return outputPath;
    } catch (error) {
      const isAbort = error instanceof Error && error.name === 'AbortError';
      this.logger.error(
        'URL download failed',
        {
          requestId: '',
          businessId: '',
          platform: 'media',
          action: 'downloadUrl',
          metadata: {
            error: isAbort
              ? 'Download timeout'
              : error instanceof Error
                ? error.message
                : String(error),
          },
        },
        error instanceof Error ? error : new Error(String(error))
      );

      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Ki?m tra FFmpeg c� s?n kh�ng
   */
  public isVideoProcessingAvailable(): boolean {
    try {
      if (FFMPEG_PATH !== 'ffmpeg') {
        return fs.existsSync(FFMPEG_PATH);
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Process media with edit data
   * Unified method for handling both URL and file path inputs
   *
   * @param input - URL or file path
   * @param mediaType - 'image' or 'video'
   * @param editData - Unified edit data
   * @returns Processed file path ready for upload to Cloudinary
   */
  public async processMediaWithEdit(
    input: string,
    mediaType: 'image' | 'video',
    editData: MediaEditDataUnified
  ): Promise<string> {
    const tempDir = path.join(process.cwd(), 'uploads', 'temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 9);
    const isUrl = input.startsWith('http://') || input.startsWith('https://');

    let inputPath: string;
    if (isUrl) {
      const ext = mediaType === 'video' ? 'mp4' : 'jpg';
      inputPath = path.join(tempDir, `downloaded_${timestamp}_${randomId}.${ext}`);

      this.logger.info('Downloading media from URL', {
        requestId: '',
        businessId: '',
        platform: 'media',
        action: 'processMediaWithEdit',
        metadata: { url: input.substring(0, 100), mediaType },
      });

      await this.downloadUrl(input, inputPath);
    } else {
      inputPath = input;
    }
    const ext = mediaType === 'video' ? 'mp4' : 'jpg';
    const outputPath = path.join(tempDir, `edited_${timestamp}_${randomId}.${ext}`);

    try {
      if (mediaType === 'image') {
        const imageEditData: ImageEditData = {
          cropX: editData.crop?.x ?? 50,
          cropY: editData.crop?.y ?? 50,
          cropWidth: editData.crop?.width ?? 100,
          cropHeight: editData.crop?.height ?? 100,
          quality: editData.quality ?? 85,
        };

        await this.processImage(inputPath, outputPath, imageEditData);
      } else {
        const videoEditData: VideoEditData = {
          trimStart: editData.trim?.start,
          trimEnd: editData.trim?.end,
          volume: editData.audio?.volume,
          isMuted: editData.audio?.muted,
        };

        await this.processVideo(inputPath, outputPath, videoEditData);
      }
      if (isUrl) {
        try {
          fs.unlinkSync(inputPath);
        } catch (err) {
          this.logger.warn('Failed to cleanup downloaded file', {
            requestId: '',
            businessId: '',
            platform: 'media',
            action: 'processMediaWithEdit',
            metadata: { path: inputPath },
          });
        }
      }

      return outputPath;
    } catch (error) {
      if (isUrl && fs.existsSync(inputPath)) {
        fs.unlinkSync(inputPath);
      }
      if (fs.existsSync(outputPath)) {
        fs.unlinkSync(outputPath);
      }
      throw error;
    }
  }
}
