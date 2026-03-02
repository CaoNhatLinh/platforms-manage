import { logError } from '@/shared/utils/logger';

const CLOUD_NAME = 'dwfjmfqqf';
const UPLOAD_PRESET = 'upload_social';
const API_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`;

export const cloudinaryService = {
    uploadMedia: async (file) => {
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
                format: data.format
            };
        } catch (error) {
            logError('Cloudinary Upload Error', error);
            throw error;
        }
    },

    getVideoThumbnailUrl: (videoUrl) => {
        if (!videoUrl || !videoUrl.includes('cloudinary.com')) {
            return null;
        }

        return videoUrl
            .replace('/video/upload/', '/video/upload/so_auto,w_400,h_400,c_fill/')
            .replace(/\.(mp4|mov|avi|mkv|webm)$/i, '.jpg');
    },

    isVideoUrl: (url) => {
        if (!url) return false;
        return /\.(mp4|mov|avi|mkv|webm)$/i.test(url) ||
            url.includes('/video/') ||
            url.includes('resource_type=video');
    }
};
