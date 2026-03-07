interface VideoEditData {
  trimStart?: number;
  trimEnd?: number;
  volume?: number;
  isMuted?: boolean;
}

interface ImageEditData {
  cropX: number;
  cropY: number;
  cropWidth: number;
  cropHeight: number;
  targetWidth?: number;
  targetHeight?: number;
  quality?: number;
}

interface MediaEditResult {
  outputPath: string;
  size: number;
  processingTime: number;
}

interface MediaEditDataUnified {
  crop?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  filters?: {
    brightness?: number;
    contrast?: number;
    saturation?: number;
  };
  trim?: {
    start?: number;
    end?: number;
  };
  audio?: {
    volume?: number;
    muted?: boolean;
  };
  quality?: number;
}

interface IMediaEditPort {
  processVideo(
    inputPath: string,
    outputPath: string,
    editData: VideoEditData
  ): Promise<MediaEditResult>;
  processImage(
    inputPath: string,
    outputPath: string,
    editData: ImageEditData
  ): Promise<MediaEditResult>;
  downloadUrl(url: string, outputPath: string): Promise<string>;
  isVideoProcessingAvailable(): boolean;
  processMediaWithEdit(
    input: string,
    mediaType: 'image' | 'video',
    editData: MediaEditDataUnified
  ): Promise<string>;
}

export {
  IMediaEditPort,
  ImageEditData,
  MediaEditDataUnified,
  MediaEditResult,
  VideoEditData
};
