interface UploadedFile {
  path: string;
  originalname: string;
  mimetype: string;
  size: number;
  buffer?: Buffer;
}

interface UploadResult {
  url: string;
  publicId?: string;
  format: string;
  width?: number;
  height?: number;
  resourceType: string;
}

interface MediaUploadOptions {
  folder?: string;
  resourceType?: 'image' | 'video' | 'auto';
  publicId?: string;
}

interface IMediaStoragePort {
  upload(filePath: string, options?: MediaUploadOptions): Promise<UploadResult>;
  uploadBuffer?(buffer: Buffer, options?: MediaUploadOptions): Promise<UploadResult>;
  delete(publicId: string): Promise<void>;
  isConfigured(): boolean;
}

export {
  IMediaStoragePort,
  MediaUploadOptions,
  UploadedFile,
  UploadResult
};
