
import { cloudinaryService } from '../services/cloudinaryService';
import { toast } from 'react-hot-toast';
export const uploadMediaFiles = async (files, onProgress) => {
    try {
        if (onProgress) onProgress(true);
        const uploadPromises = files.map(file => cloudinaryService.uploadMedia(file));
        const uploadedMedia = await Promise.all(uploadPromises);
        toast.success('Media uploaded successfully!');
        return uploadedMedia;
    } catch (error) {
        console.error("Upload failed:", error);
        toast.error("Failed to upload media.");
        throw error;
    } finally {
        if (onProgress) onProgress(false);
    }
};
export const createMediaFromUrl = (url, type = 'image') => {
    return {
        url,
        type,
        resource_type: type
    };
};
export const isVideoMedia = (mediaItem) => {
    if (!mediaItem) return false;
    return (
        mediaItem.type?.startsWith('video') ||
        mediaItem.resource_type === 'video' ||
        mediaItem.url?.match(/\.(mp4|mov|avi)$/i)
    );
};
