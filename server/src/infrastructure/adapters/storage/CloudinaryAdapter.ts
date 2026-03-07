/**
 * CloudinaryAdapter
 *
 * Infrastructure Layer - Adapter for Cloudinary cloud storage
 * Implements Domain port IMediaStoragePort
 */

import { config } from '@config/app.config';
import { ILogger } from '@domain/ports/ILogger';
import { DomainError, ErrorCode, ErrorSeverity } from '@domain/errors/DomainError';
import {
  IMediaStoragePort,
  MediaUploadOptions,
  UploadResult as DomainUploadResult,
} from '@domain/ports/IMediaStoragePort';
import { v2 as cloudinary, UploadApiResponse, UploadApiErrorResponse } from 'cloudinary';
export interface ICloudinaryAdapter {
  upload(filePath: string, options?: UploadOptions): Promise<UploadResult>;
  uploadBuffer(buffer: Buffer, options?: UploadOptions): Promise<UploadResult>;
  delete(publicId: string): Promise<void>;
  getUrl(publicId: string, options?: TransformOptions): string;
  isConfigured(): boolean;
}

export interface UploadOptions {
  folder?: string;
  resourceType?: 'image' | 'video' | 'raw' | 'auto';
  publicId?: string;
  transformation?: TransformOptions;
}

export interface TransformOptions {
  width?: number;
  height?: number;
  crop?: string;
  quality?: string | number;
  format?: string;
}

export interface UploadResult {
  publicId: string;
  secureUrl: string;
  url: string;
  format: string;
  width?: number;
  height?: number;
  bytes: number;
  resourceType: string;
}
export class CloudinaryAdapter implements ICloudinaryAdapter, IMediaStoragePort {
  private configured = false;

  constructor(private readonly logger: ILogger) {
    this.initializeClient();
  }

  // === IMediaStoragePort implementation ===

  public isConfigured(): boolean {
    return this.configured;
  }

  private initializeClient(): void {
    const { cloudName, apiKey, apiSecret } = config.cloudinary;

    if (!cloudName || !apiKey || !apiSecret) {
      this.logger.warn('Cloudinary not fully configured', {
        action: 'cloudinary_init',
      });
      return;
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });

    this.configured = true;
    this.logger.info('Cloudinary initialized successfully', {
      action: 'cloudinary_init',
    });
  }

  /**
   * Upload file t? path
   */
  public async upload(filePath: string, options?: UploadOptions): Promise<UploadResult> {
    if (!this.configured) {
      throw new DomainError({
        code: ErrorCode.INTERNAL_ERROR,
        severity: ErrorSeverity.CRITICAL,
        safeMessage: 'Cloudinary is not configured',
        context: { requestId: '', businessId: 'system', platform: 'storage', action: 'upload_file' },
        isRecoverable: false,
      });
    }

    try {
      const uploadOptions = {
        folder: options?.folder || 'social-media-posts',
        resource_type: options?.resourceType || 'auto',
        public_id: options?.publicId,
        transformation: options?.transformation ? [options.transformation] : undefined,
      };

      const result = await cloudinary.uploader.upload(filePath, uploadOptions);

      this.logger.info('File uploaded to Cloudinary', {
        action: 'cloudinary_upload',
        metadata: { publicId: result.public_id, bytes: result.bytes },
      });

      return this.mapToUploadResult(result);
    } catch (error) {
      this.logger.error('Cloudinary upload failed', {
        action: 'cloudinary_upload',
        metadata: { error: error instanceof Error ? error.message : 'Unknown error' },
      });
      throw error;
    }
  }

  /**
   * Upload t? buffer (cho multer)
   */
  public async uploadBuffer(buffer: Buffer, options?: UploadOptions): Promise<UploadResult> {
    if (!this.configured) {
      throw new DomainError({
        code: ErrorCode.INTERNAL_ERROR,
        severity: ErrorSeverity.CRITICAL,
        safeMessage: 'Cloudinary is not configured',
        context: { requestId: '', businessId: 'system', platform: 'storage', action: 'upload_buffer' },
        isRecoverable: false,
      });
    }

    return new Promise((resolve, reject) => {
      const uploadOptions = {
        folder: options?.folder || 'social-media-posts',
        resource_type: options?.resourceType || ('auto' as const),
        public_id: options?.publicId,
      };

      const uploadStream = cloudinary.uploader.upload_stream(
        uploadOptions,
        (error: UploadApiErrorResponse | undefined, result: UploadApiResponse | undefined) => {
          if (error) {
            this.logger.error('Cloudinary buffer upload failed', {
              action: 'cloudinary_upload_buffer',
              metadata: { error: error.message },
            });
            reject(error);
            return;
          }

          if (result) {
            this.logger.info('Buffer uploaded to Cloudinary', {
              action: 'cloudinary_upload_buffer',
              metadata: { publicId: result.public_id, bytes: result.bytes },
            });
            resolve(this.mapToUploadResult(result));
          }
        }
      );
      const Readable = require('stream').Readable;
      const stream = new Readable();
      stream.push(buffer);
      stream.push(null);
      stream.pipe(uploadStream);
    });
  }

  /**
   * X�a file t? Cloudinary
   */
  public async delete(publicId: string): Promise<void> {
    if (!this.configured) {
      throw new DomainError({
        code: ErrorCode.INTERNAL_ERROR,
        severity: ErrorSeverity.CRITICAL,
        safeMessage: 'Cloudinary is not configured',
        context: {
          requestId: '',
          businessId: 'system',
          platform: 'storage',
          action: 'delete_file',
        },
        isRecoverable: false,
      });
    }

    try {
      await cloudinary.uploader.destroy(publicId);

      this.logger.info('File deleted from Cloudinary', {
        action: 'cloudinary_delete',
        metadata: { publicId },
      });
    } catch (error) {
      this.logger.error('Cloudinary delete failed', {
        action: 'cloudinary_delete',
        metadata: { publicId, error: error instanceof Error ? error.message : 'Unknown error' },
      });
      throw error;
    }
  }

  /**
   * Build URL v?i transformations
   */
  public getUrl(publicId: string, options?: TransformOptions): string {
    if (!this.configured) {
      return '';
    }

    return cloudinary.url(publicId, {
      secure: true,
      transformation: options ? [options] : undefined,
    });
  }

  private mapToUploadResult(result: UploadApiResponse): UploadResult {
    return {
      publicId: result.public_id,
      secureUrl: result.secure_url,
      url: result.url,
      format: result.format,
      width: result.width,
      height: result.height,
      bytes: result.bytes,
      resourceType: result.resource_type,
    };
  }
}
