import { logError } from '../utils/logger';

const CLOUD_NAME = 'dwfjmfqqf';
const UPLOAD_PRESET = 'upload_social';
const API_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`;
const VIDEO_EXTENSIONS_PATTERN = /\.(mp4|mov|avi|mkv|webm)$/i;
const VIDEO_UPLOAD_PATH = '/video/upload/';
const VIDEO_THUMBNAIL_TRANSFORM = '/video/upload/so_auto,w_400,h_400,c_fill/';

const uploadMedia = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', UPLOAD_PRESET);

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'Upload failed');
    }

    const data = await response.json();
    return {
      url: data.secure_url,
      type: data.resource_type,
      public_id: data.public_id,
      original_filename: data.original_filename,
      bytes: data.bytes,
      duration: data.duration,
      width: data.width,
      height: data.height,
      format: data.format,
    };
  } catch (error) {
    logError('Cloudinary Upload Error', error);
    throw error;
  }
};

const getVideoThumbnailUrl = (videoUrl) => {
  if (!videoUrl || !videoUrl.includes('cloudinary.com')) {
    return null;
  }

  return videoUrl
    .replace(VIDEO_UPLOAD_PATH, VIDEO_THUMBNAIL_TRANSFORM)
    .replace(VIDEO_EXTENSIONS_PATTERN, '.jpg');
};

const isVideoUrl = (url) => {
  if (!url) return false;
  return (
    VIDEO_EXTENSIONS_PATTERN.test(url) ||
    url.includes('/video/') ||
    url.includes('resource_type=video')
  );
};

const cloudinaryService = {
  uploadMedia,
  getVideoThumbnailUrl,
  isVideoUrl,
};

export { cloudinaryService };
