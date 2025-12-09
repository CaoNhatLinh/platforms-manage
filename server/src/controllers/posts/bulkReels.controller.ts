import { Response } from 'express';
import { AuthenticatedRequest } from '../../types';
import { ERROR_MESSAGES, HTTP_STATUS, POST_STATUS } from '../../constants';
import { socialAccountsService } from '../../services/socialAccounts.service';
import { facebookMediaService } from '../../services/platforms/facebook/media.service';
import { instagramService } from '../../services/platforms/instagram/instagram.service';
import { draftsRepository } from '../../repositories/drafts.repository';
import { postsRepository } from '../../repositories/posts.repository';

interface ReelItem {
    videoUrl: string;
    title: string;
    description?: string;
    socialAccountIds: string[];
    scheduledTime?: string | number | null;
    isDraft?: boolean;
    publishNow?: boolean;
}

interface ReelResult {
    reelIndex: number;
    title: string;
    status: 'published' | 'scheduled' | 'draft' | 'failed';
    platformResults: {
        platform: string;
        accountName: string;
        success: boolean;
        error?: string;
        errorCode?: string;
        scheduled?: boolean;
    }[];
}

const processReelForPlatform = async (
    reel: ReelItem,
    account: any
): Promise<{ platform: string; accountName: string; success: boolean; error?: string; errorCode?: string }> => {
    const platform = account.provider.replace('_business', '').replace('_page', '');

    try {
        if (platform === 'facebook') {
            const scheduledPublishTime = reel.scheduledTime
                ? Math.floor(new Date(reel.scheduledTime).getTime() / 1000)
                : undefined;

            await facebookMediaService.publishFacebookReel(
                account.providerId,
                reel.videoUrl,
                reel.description || reel.title,
                account.accessToken,
                scheduledPublishTime,
                reel.title
            );
        } else if (platform === 'instagram') {
            await instagramService.publishToInstagram(
                account.providerId,
                undefined,
                reel.videoUrl,
                'REELS',
                reel.description || reel.title,
                account.accessToken
            );
        }

        return {
            platform,
            accountName: account.name,
            success: true
        };
    } catch (error: any) {
        return {
            platform,
            accountName: account.name,
            success: false,
            error: error.message,
            errorCode: error.errorCode
        };
    }
};

const processReel = async (
    reel: ReelItem,
    reelIndex: number,
    userId: string,
    accounts: any[]
): Promise<ReelResult> => {

    // Save as Draft
    if (reel.isDraft) {
        try {
            await draftsRepository.createDraft({
                userId,
                type: 'reel',
                content: reel.description || '',
                reelTitle: reel.title,
                mediaUrls: [reel.videoUrl],
                socialAccountIds: reel.socialAccountIds,
                isReel: true
            });

            // Hiển thị các platform target cho draft
            const targetPlatforms = accounts.map(acc => ({
                platform: acc.provider.replace('_business', '').replace('_page', ''),
                accountName: acc.name,
                success: true
            }));

            return {
                reelIndex,
                title: reel.title,
                status: 'draft',
                platformResults: targetPlatforms.length > 0 ? targetPlatforms : [{
                    platform: 'system',
                    accountName: 'Draft',
                    success: true
                }]
            };
        } catch (error: any) {
            return {
                reelIndex,
                title: reel.title,
                status: 'failed',
                platformResults: [{
                    platform: 'system',
                    accountName: 'Draft',
                    success: false,
                    error: error.message
                }]
            };
        }
    }

    // Schedule for later
    if (reel.scheduledTime && !reel.publishNow) {
        try {
            await postsRepository.createPost({
                userId,
                content: reel.description || '',
                mediaUrls: [reel.videoUrl],
                socialAccountIds: reel.socialAccountIds,
                scheduledTime: new Date(reel.scheduledTime),
                isReel: true,
                reelTitle: reel.title,
                status: 'SCHEDULED'
            });

            // Hiển thị các platform target cho scheduled
            const targetPlatforms = accounts.map(acc => ({
                platform: acc.provider.replace('_business', '').replace('_page', ''),
                accountName: acc.name,
                success: true,
                scheduled: true
            }));

            return {
                reelIndex,
                title: reel.title,
                status: 'scheduled',
                platformResults: targetPlatforms.length > 0 ? targetPlatforms : [{
                    platform: 'system',
                    accountName: 'Scheduled',
                    success: true
                }]
            };
        } catch (error: any) {
            return {
                reelIndex,
                title: reel.title,
                status: 'failed',
                platformResults: [{
                    platform: 'system',
                    accountName: 'Scheduled',
                    success: false,
                    error: error.message
                }]
            };
        }
    }

    // Publish now
    const platformPromises = accounts.map(account => processReelForPlatform(reel, account));
    const platformResults = await Promise.allSettled(platformPromises);

    const results = platformResults.map((result, idx) => {
        if (result.status === 'fulfilled') {
            return result.value;
        } else {
            return {
                platform: accounts[idx].provider.replace('_business', '').replace('_page', ''),
                accountName: accounts[idx].name,
                success: false,
                error: result.reason?.message || 'Unknown error'
            };
        }
    });

    const hasSuccess = results.some(r => r.success);

    return {
        reelIndex,
        title: reel.title,
        status: hasSuccess ? 'published' : 'failed',
        platformResults: results
    };
};

export const bulkReelsController = {
    bulkImportReels: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const { reels } = req.body as { reels: ReelItem[] };

            if (!reels || !Array.isArray(reels) || reels.length === 0) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Không có reel nào để xử lý'
                });
            }

            const allAccounts = await socialAccountsService.getUserSocialAccounts(userId);

            const reelPromises = reels.map(async (reel, index) => {
                const targetAccounts = allAccounts.filter((acc: any) =>
                    reel.socialAccountIds.includes(acc.id)
                );

                if (targetAccounts.length === 0) {
                    return {
                        reelIndex: index,
                        title: reel.title,
                        status: 'failed' as const,
                        platformResults: [{
                            platform: 'system',
                            accountName: 'N/A',
                            success: false,
                            error: 'Không tìm thấy tài khoản được chọn'
                        }]
                    };
                }

                return processReel(reel, index, userId, targetAccounts);
            });

            const settledResults = await Promise.allSettled(reelPromises);

            const results: ReelResult[] = settledResults.map((result, index) => {
                if (result.status === 'fulfilled') {
                    return result.value;
                } else {
                    return {
                        reelIndex: index,
                        title: reels[index]?.title || `Reel ${index + 1}`,
                        status: 'failed' as const,
                        platformResults: [{
                            platform: 'system',
                            accountName: 'N/A',
                            success: false,
                            error: result.reason?.message || 'Unknown error'
                        }]
                    };
                }
            });

            const summary = {
                published: results.filter(r => r.status === 'published').length,
                scheduled: results.filter(r => r.status === 'scheduled').length,
                drafts: results.filter(r => r.status === 'draft').length,
                failed: results.filter(r => r.status === 'failed').length,
                total: results.length
            };

            const success = summary.failed < summary.total;

            return res.status(success ? HTTP_STATUS.OK : HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success,
                summary,
                results,
                message: success
                    ? `Đã xử lý ${summary.total} reels: ${summary.published} published, ${summary.scheduled} scheduled, ${summary.drafts} drafts, ${summary.failed} failed`
                    : 'Tất cả reels đều thất bại'
            });

        } catch (error: any) {
            console.error('[BulkReels] Error:', error);
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message || ERROR_MESSAGES.INTERNAL_SERVER_ERROR
            });
        }
    }
};