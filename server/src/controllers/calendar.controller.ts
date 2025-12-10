import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { HTTP_STATUS, ERROR_MESSAGES } from '../constants';
import { postsAggregatorService } from '../services/orchestrators/aggregator.orchestrator';
import { storiesRepository } from '../repositories/stories.repository';
import { socialAccountsService } from '../services/socialAccounts.service';
import { facebookStoriesService } from '../services/platforms/meta/facebook/stories.service';
import { instagramStoriesService } from '../services/platforms/meta/instagram';

interface CalendarEvent {
    id: string;
    type: 'post' | 'reel' | 'story';
    title: string;
    scheduledTime?: Date;
    publishedAt?: Date;
    status: 'draft' | 'scheduled' | 'published' | 'failed';
    platform: string[];
    thumbnailUrl?: string;
    mediaUrls?: string[];
    mediaType?: 'image' | 'video' | 'text' | 'carousel' | 'link';
    permalinkUrl?: string;
    account?: {
        id: string;
        name: string;
        avatarUrl?: string;
    };
    accountName?: string;
}

export const calendarController = {
    getCalendarEvents: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const month = parseInt(req.query.month as string) || new Date().getMonth() + 1;
            const year = parseInt(req.query.year as string) || new Date().getFullYear();
            const includePublished = req.query.includePublished !== 'false';
            const includeScheduled = req.query.includeScheduled !== 'false';

            const startOfMonth = new Date(year, month - 1, 1);
            const endOfMonth = new Date(year, month, 0, 23, 59, 59);

            const events: CalendarEvent[] = [];

            const accounts = await socialAccountsService.getUserSocialAccounts(userId);

            const isVideoUrl = (url: string): boolean => {
                if (!url) return false;
                return /\.(mp4|mov|avi|mkv|webm)$/i.test(url) ||
                    url.includes('/video/') ||
                    url.includes('resource_type=video');
            };

            const getVideoThumbnail = (videoUrl: string): string => {
                if (!videoUrl || !videoUrl.includes('cloudinary.com')) return videoUrl;
                return videoUrl
                    .replace('/video/upload/', '/video/upload/so_auto,w_400,h_400,c_fill/')
                    .replace(/\.(mp4|mov|avi|mkv|webm)$/i, '.jpg');
            };

            try {
                const posts = await postsAggregatorService.getAggregatedPosts(accounts, {
                    userId,
                    startDate: startOfMonth,
                    endDate: endOfMonth
                });

                for (const post of posts) {
                    if (post.status === 'published' && !includePublished) continue;
                    if (post.status === 'scheduled' && !includeScheduled) continue;

                    let mediaType: 'image' | 'video' | 'text' | 'carousel' | 'link' = 'text';
                    const firstMedia = post.mediaUrls?.[0] || post.mediaUrl || post.thumbnailUrl;

                    if (post.isReel || post.videoUrl || (firstMedia && isVideoUrl(firstMedia))) {
                        mediaType = 'video';
                    } else if (post.mediaUrls && post.mediaUrls.length > 1) {
                        mediaType = 'carousel';
                    } else if (firstMedia) {
                        mediaType = 'image';
                    } else if (post.link) {
                        mediaType = 'link';
                    }

                    let thumbnailUrl = post.thumbnailUrl || post.mediaUrl || post.mediaUrls?.[0];
                    if (thumbnailUrl && isVideoUrl(thumbnailUrl)) {
                        thumbnailUrl = getVideoThumbnail(thumbnailUrl);
                    }

                    events.push({
                        id: post.id,
                        type: post.isReel ? 'reel' : 'post',
                        title: post.content?.substring(0, 50) || 'Untitled',
                        scheduledTime: post.scheduledTime,
                        publishedAt: post.createdAt,
                        status: (post.status as CalendarEvent['status']) || 'published',
                        platform: [post.platform],
                        thumbnailUrl,
                        mediaUrls: post.mediaUrls || (post.mediaUrl ? [post.mediaUrl] : []),
                        mediaType,
                        permalinkUrl: post.link,
                        account: post.account,
                        accountName: post.accountName || post.account?.name
                    });
                }
            } catch (err: any) {
                console.error('Error fetching posts for calendar:', err.message);
            }

            try {
                const stories = await storiesRepository.getScheduledStories(userId);

                for (const story of stories) {
                    const storyTime = story.scheduledTime || story.createdAt;
                    if (storyTime < startOfMonth || storyTime > endOfMonth) continue;
                    if (!includeScheduled && story.status === 'scheduled') continue;

                    const platforms: string[] = [];
                    if (story.facebookTargets?.length) platforms.push('facebook');
                    if (story.instagramTargets?.length) platforms.push('instagram');

                    if (platforms.length === 0 && story.socialAccountIds?.length) {
                        platforms.push('facebook', 'instagram');
                    }

                    events.push({
                        id: story.id,
                        type: 'story',
                        title: 'Story',
                        scheduledTime: story.scheduledTime,
                        status: story.status,
                        platform: platforms.length ? platforms : ['facebook'],
                        thumbnailUrl: story.thumbnailUrl || story.mediaUrls?.[0]
                    });
                }
            } catch (err: any) {
                console.error('Error fetching scheduled stories for calendar:', err.message);
            }

            if (includePublished) {
                for (const account of accounts) {
                    try {
                        if (account.provider === 'facebook_page' && account.providerId && account.accessToken) {
                            const fbStories = await facebookStoriesService.getPageStories(account.providerId, account.accessToken);
                            for (const story of fbStories) {
                                const creationTime = story.creation_time;
                                if (!creationTime) continue;

                                const timestamp = typeof creationTime === 'number'
                                    ? creationTime
                                    : parseInt(creationTime, 10);
                                const storyTime = new Date(timestamp * 1000);

                                if (isNaN(storyTime.getTime()) || storyTime < startOfMonth || storyTime > endOfMonth) continue;

                                if (story.status && story.status !== 'published') continue;

                                events.push({
                                    id: `fb_story_${story.post_id || story.media_id}`,
                                    type: 'story',
                                    title: 'Facebook Story',
                                    publishedAt: storyTime,
                                    status: 'published',
                                    platform: ['facebook'],
                                    thumbnailUrl: story.source || undefined,
                                    mediaUrls: story.source ? [story.source] : [],
                                    mediaType: story.media_type?.toLowerCase(),
                                    permalinkUrl: story.url,
                                    account: {
                                        id: account.id || account.providerId,
                                        name: account.name,
                                        avatarUrl: account.avatar
                                    },
                                    accountName: account.name
                                });
                            }
                        }

                        if (account.provider === 'instagram_business' && account.providerId && account.accessToken) {
                            const igStories = await instagramStoriesService.getInstagramStories(account.providerId, account.accessToken);
                            for (const story of igStories) {
                                const storyTime = new Date(story.timestamp);
                                if (isNaN(storyTime.getTime()) || storyTime < startOfMonth || storyTime > endOfMonth) continue;

                                events.push({
                                    id: `ig_story_${story.id}`,
                                    type: 'story',
                                    title: 'Instagram Story',
                                    publishedAt: storyTime,
                                    status: 'published',
                                    platform: ['instagram'],
                                    thumbnailUrl: story.thumbnail_url || story.media_url,
                                    mediaUrls: story.media_url ? [story.media_url] : [],
                                    mediaType: story.media_type === 'VIDEO' ? 'video' : 'image',
                                    permalinkUrl: story.permalink,
                                    account: {
                                        id: account.id || account.providerId,
                                        name: account.name,
                                        avatarUrl: account.avatar
                                    },
                                    accountName: account.name
                                });
                            }
                        }
                    } catch (err: any) {
                        console.error(`Error fetching platform stories for ${account.name}:`, err.message);
                    }
                }
            }

            events.sort((a, b) => {
                const timeA = a.scheduledTime || a.publishedAt || new Date(0);
                const timeB = b.scheduledTime || b.publishedAt || new Date(0);
                return timeA.getTime() - timeB.getTime();
            });

            res.json({
                success: true,
                data: {
                    events,
                    meta: {
                        month,
                        year,
                        total: events.length,
                        startOfMonth: startOfMonth.toISOString(),
                        endOfMonth: endOfMonth.toISOString()
                    }
                }
            });

        } catch (error: any) {
            console.error('Calendar Error:', error);
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    }
};