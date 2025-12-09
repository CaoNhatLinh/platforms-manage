/**
 * Media Handler (Clean Architecture)
 * Orchestrates media upload operations across platforms
 */

import { metaService } from '../services/platforms/meta';
import { SocialAccount } from '../types';
import { isVideoUrl, getMediaType } from '../utils/media.utils';

export interface UploadMediaOptions {
    mediaUrl: string;
    pageId: string;
    accessToken: string;
    platform: 'facebook' | 'instagram';
    caption?: string;
    isReel?: boolean;
}

export interface UploadResult {
    success: boolean;
    id?: string;
    error?: string;
    platform: string;
}

export class MediaHandler {

    /**
     * Upload media to platform
     */
    async uploadMedia(options: UploadMediaOptions): Promise<UploadResult> {
        const { platform, mediaUrl, pageId, accessToken, caption, isReel } = options;
        const mediaType = getMediaType(mediaUrl);

        try {
            if (platform === 'facebook') {
                return await this.uploadToFacebook(pageId, mediaUrl, accessToken, mediaType, isReel);
            }

            if (platform === 'instagram') {
                return await this.uploadToInstagram(pageId, mediaUrl, accessToken, caption, mediaType);
            }

            return { success: false, error: `Unsupported platform: ${platform}`, platform };
        } catch (error: any) {
            console.error(`Error uploading media to ${platform}:`, error);
            return {
                success: false,
                error: error.message || 'Upload failed',
                platform
            };
        }
    }

    /**
     * Get media from account
     */
    async getMedia(account: SocialAccount, limit: number = 25): Promise<any[]> {
        const platform = this.getPlatformFromProvider(account.provider);

        try {
            if (platform === 'instagram') {
                return await metaService.instagram.getInstagramMedia(
                    account.providerId,
                    account.accessToken,
                    true // skipPageLookup since we have the IG user ID
                ) || [];
            }

            // Facebook doesn't have a dedicated "media" endpoint like IG
            // Media is accessed through posts
            return [];
        } catch (error) {
            console.error(`Error fetching media for ${account.name}:`, error);
            return [];
        }
    }

    // Private upload methods
    private async uploadToFacebook(
        pageId: string,
        mediaUrl: string,
        accessToken: string,
        mediaType: string,
        isReel?: boolean
    ): Promise<UploadResult> {
        if (isReel || mediaType === 'video') {
            // Use reel/video upload - publishFromUrl is in reelsService
            const result = await metaService.facebook.publishFromUrl(
                pageId,
                mediaUrl,
                '', // caption
                accessToken
            );
            return {
                success: !!result?.id,
                id: result?.id,
                platform: 'facebook'
            };
        } else {
            // Photo upload
            const result = await metaService.facebook.uploadPhoto(
                pageId,
                undefined, // file
                mediaUrl,  // url
                undefined, // caption
                accessToken
            );
            return {
                success: !!result?.id,
                id: result?.id,
                platform: 'facebook'
            };
        }
    }

    private async uploadToInstagram(
        pageId: string,
        mediaUrl: string,
        accessToken: string,
        caption?: string,
        mediaType?: string
    ): Promise<UploadResult> {
        const isVideo = mediaType === 'video';

        const result = await metaService.instagram.publishToInstagram(
            pageId,
            isVideo ? undefined : mediaUrl, // imageUrl
            isVideo ? mediaUrl : undefined, // videoUrl
            isVideo ? 'REELS' : 'IMAGE',
            caption || '',
            accessToken,
            true // skipPageLookup
        );

        return {
            success: !!result?.id,
            id: result?.id,
            platform: 'instagram'
        };
    }

    private getPlatformFromProvider(provider: string): string {
        if (provider === 'facebook_page') return 'facebook';
        if (provider === 'instagram_business') return 'instagram';
        return 'unknown';
    }
}

export const mediaHandler = new MediaHandler();
