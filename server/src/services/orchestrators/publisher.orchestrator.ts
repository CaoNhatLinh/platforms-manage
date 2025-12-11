/**
 * Publisher Orchestrator
 * Handles cross-platform publishing logic
 */

import { facebookService } from '../platforms/meta/facebook';
import { googleService } from '../platforms/google/google.service';
import { SocialAccountsRepository } from '../../repositories/socialAccounts.repository';
import { validateFacebookPost, validateInstagramPost, validateGooglePost } from '../validators/post.validator';
import { PLATFORM_NAMES, POST_STATUS, ERROR_MESSAGES } from '../../constants';
import { instagramPostsService } from '../platforms/meta/instagram';
import { postsRepository } from '../../repositories/posts.repository';

export interface PostPayload {
    message?: string;
    mediaUrls?: string[];
    link?: string;
    socialAccountIds?: string[];
    scheduleTime?: string | Date;
    platformSpecific?: Record<string, any>;
    userId: string;
    isReel?: boolean;
    reelTitle?: string;
}

const findPageForPlatform = (
    platform: string,
    targetId: string,
    pages: any[]
): { success: boolean; page?: any; error?: string } => {
    switch (platform) {
        case 'instagram': {
            const page = pages.find((p: any) => p.instagram_business_account?.id === targetId);
            if (!page) {
                return {
                    success: false,
                    error: `Không tìm thấy tài khoản Instagram ${targetId}`
                };
            }
            return { success: true, page };
        }

        case 'facebook': {
            const page = pages.find((p: any) => p.id === targetId);
            if (!page) {
                return {
                    success: false,
                    error: ERROR_MESSAGES.NO_PAGE_FOUND
                };
            }
            return { success: true, page };
        }

        default:
            return {
                success: false,
                error: `Platform không hỗ trợ: ${platform}`
            };
    }
};

const validatePlatformContent = (
    platform: string,
    platformData: { message?: string; mediaUrls: string[]; link?: string }
): { isValid: boolean; canSkip: boolean; reason?: string } => {
    switch (platform) {
        case 'instagram':
            return validateInstagramPost(platformData.message, platformData.mediaUrls);
        case 'facebook':
            return validateFacebookPost(platformData.message, platformData.mediaUrls, platformData.link);
        case 'google':
            return validateGooglePost(platformData.message, platformData.mediaUrls, platformData.link);
        default:
            return {
                isValid: false,
                canSkip: false,
                reason: `Không có validator cho platform: ${platform}`
            };
    }
};

const publishToPlatform = async (
    platform: string,
    page: any,
    targetId: string,
    platformData: { message?: string; mediaUrls: string[]; link?: string },
    accessToken: string,
    scheduledPublishTime?: number,
    isReel?: boolean,
    reelTitle?: string
): Promise<void> => {
    switch (platform) {
        case 'instagram':
            await instagramPostsService.publishInstagramPost(
                targetId,
                platformData.message || '',
                platformData.mediaUrls,
                accessToken
            );
            break;

        case 'facebook':
            await facebookService.publishFacebookPost(
                targetId,
                platformData.message || '',
                platformData.mediaUrls,
                platformData.link,
                accessToken,
                scheduledPublishTime,
                isReel,
                reelTitle
            );
            break;

        case 'google':
            await googleService.createPost(
                targetId,
                accessToken,
                {
                    message: platformData.message,
                    mediaUrls: platformData.mediaUrls
                }
            );
            break;

        default:
            throw new Error(`Chưa hỗ trợ publish cho platform: ${platform}`);
    }
};





const processSocialAccount = async (
    account: any,
    originalData: { message?: string; mediaUrls: string[]; link?: string },
    scheduledPublishTime?: number,
    isReel?: boolean,
    reelTitle?: string,
    platformSpecific?: Record<string, any>
) => {
    try {
        const platform = account.provider.replace('_business', '').replace('_page', '');


        let platformData = { ...originalData };
        if (platformSpecific && platformSpecific[platform]) {
            platformData = { ...platformData, ...platformSpecific[platform] };
        }

        const validation = validatePlatformContent(platform, platformData);

        if (!validation.isValid) {
            return {
                success: false,
                status: POST_STATUS.FAILED,
                error: validation.reason,
                platform,
                accountId: account.id,
                accountName: account.name
            };
        }


        if (scheduledPublishTime && platform !== 'facebook') {
            try {
                await postsRepository.createPost({
                    userId: account.userId,
                    content: platformData.message || '',
                    mediaUrls: platformData.mediaUrls,
                    link: platformData.link,
                    scheduledTime: new Date(scheduledPublishTime * 1000),
                    status: 'SCHEDULED',
                    platform: platform as any,
                    socialAccountIds: [account.id],
                    isReel,
                    reelTitle,
                    platformSpecific
                });

                return {
                    success: true,
                    status: POST_STATUS.SCHEDULED,
                    platform,
                    accountId: account.id,
                    accountName: account.name,
                    message: `Đã lên lịch đăng bài cho ${account.name}`
                };
            } catch (scheduleError: any) {
                console.error(`❌ Lỗi lên lịch cho ${account.name}:`, scheduleError);
                return {
                    success: false,
                    status: POST_STATUS.FAILED,
                    error: `Lỗi lên lịch: ${scheduleError.message}`,
                    platform,
                    accountId: account.id,
                    accountName: account.name
                };
            }
        }

        await publishToPlatform(
            platform,
            null,
            account.providerId,
            platformData,
            account.accessToken,
            scheduledPublishTime,
            isReel,
            reelTitle
        );

        const isScheduled = !!scheduledPublishTime;

        return {
            success: true,
            status: isScheduled ? POST_STATUS.SCHEDULED : POST_STATUS.SUCCESS,
            platform,
            accountId: account.id,
            accountName: account.name,
            message: isScheduled ? `Đã lên lịch đăng bài cho ${account.name}` : `Đăng lên ${account.name} thành công`
        };
    } catch (error: any) {
        console.error(`❌ Đăng bài thất bại cho ${account.name}:`, error);
        return {
            success: false,
            status: POST_STATUS.FAILED,
            error: error.message,
            platform: account.provider.replace('_business', '').replace('_page', ''),
            accountId: account.id,
            accountName: account.name
        };
    }
};

export const postProcessor = {

    processPost: async (payload: PostPayload) => {
        const {
            message,
            mediaUrls = [],
            link,
            socialAccountIds = [],
            scheduleTime,
            platformSpecific,
            userId,
            isReel: userSetReel,
            reelTitle
        } = payload;

        if (socialAccountIds.length === 0) {
            throw new Error('Phải chọn ít nhất 1 tài khoản');
        }


        const isVideoUrl = (url: string): boolean => {
            if (!url) return false;
            return /\.(mp4|mov|avi|mkv|webm)$/i.test(url) ||
                url.includes('/video/') ||
                url.includes('resource_type=video');
        };



        const hasVideo = mediaUrls.some(url => isVideoUrl(url)) ||
            Boolean(link && isVideoUrl(link));
        const isReel: boolean | undefined = userSetReel !== undefined ? userSetReel : hasVideo;

        const now = new Date();
        const scheduleDate = scheduleTime ? new Date(scheduleTime) : null;
        const minScheduleTime = new Date(now.getTime() + 10 * 60 * 1000);

        let scheduledPublishTime: number | undefined;
        let isScheduled = false;

        if (scheduleDate && scheduleDate > now) {

            if (scheduleDate < minScheduleTime) {
                throw new Error('Thời gian lên lịch phải cách hiện tại ít nhất 10 phút');
            }
            isScheduled = true;
            scheduledPublishTime = Math.floor(scheduleDate.getTime() / 1000);
        }

        const socialAccountsRepo = new SocialAccountsRepository();
        const socialAccounts = await Promise.all(
            socialAccountIds.map(id => socialAccountsRepo.getSocialAccountById(id))
        );

        const validAccounts = socialAccounts.filter(account =>
            account && account.userId === userId
        ) as any[];

        if (validAccounts.length === 0) {
            throw new Error('Không tìm thấy tài khoản hợp lệ');
        }

        const originalData = { message, mediaUrls, link };
        const promises = validAccounts.map(account =>
            processSocialAccount(account, originalData, scheduledPublishTime, isReel, reelTitle, platformSpecific)
        );


        const settledResults = await Promise.allSettled(promises);


        const results = settledResults.map((result, index) => {
            if (result.status === 'fulfilled') {
                return result.value;
            } else {

                const account = validAccounts[index];
                return {
                    success: false,
                    status: POST_STATUS.FAILED,
                    error: result.reason?.message || 'Unknown error',
                    errorCode: result.reason?.errorCode,
                    platform: account.provider.replace('_business', '').replace('_page', ''),
                    accountId: account.id,
                    accountName: account.name
                };
            }
        });

        const hasFailures = results.some((r: any) => r.status === POST_STATUS.FAILED);
        const hasSuccess = results.some((r: any) => r.status === POST_STATUS.SUCCESS || r.status === POST_STATUS.SCHEDULED);
        const success = hasSuccess || !hasFailures;

        const postData = {
            content: message || '',
            mediaUrls,
            link,
            socialAccountIds,
            results,
            status: success ? POST_STATUS.PUBLISHED : POST_STATUS.FAILED,
            platform: PLATFORM_NAMES.FACEBOOK,
            scheduledTime: scheduleTime,
            platformSpecific
        };

        return {
            success,
            results,
            postData
        };
    }
};