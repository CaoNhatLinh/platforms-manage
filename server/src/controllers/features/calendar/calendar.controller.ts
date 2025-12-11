import { Response } from 'express';
import { AuthenticatedRequest } from '../../../types';
import { HTTP_STATUS, ERROR_MESSAGES } from '../../../constants';
import { postsAggregatorService } from '../../../services/orchestrators/aggregator.orchestrator';
import { storiesRepository } from '../../../repositories/stories.repository';
import { socialAccountsService } from '../../../services/socialAccounts.service';
import { instagramStoriesService } from '../../../services/platforms/meta/instagram';
import { facebookService } from '../../../services/platforms/meta';

interface CalendarEvent {
    id: string;
    type: 'post' | 'reel' | 'story';
    title: string;
    scheduledTime?: Date;
    publishedAt?: Date;
    status: 'draft' | 'scheduled' | 'published' | 'failed';
    platform: string[];
    mediaType?: 'image' | 'video' | 'text' | 'carousel' | 'link';
    media?: { type: 'image' | 'video'; url: string; thumbnailUrl?: string }[];
    permalink?: string; // Link đến bài viết trên platform
    sharedLink?: string; // Link mà user share
    account?: {
        id: string;
        name: string;
        avatarUrl?: string;
    };
    accountName?: string;
    insights?: {
        views?: number;
        reach?: number;
        interactions?: number;
        clicks?: number;
        follows?: number;
        generated_time?: Date;
    };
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
                    const firstMedia = post.media?.[0];

                    if (post.isReel || (firstMedia && firstMedia.type === 'video')) {
                        mediaType = 'video';
                    } else if (post.media && post.media.length > 1) {
                        mediaType = 'carousel';
                    } else if (post.sharedLink) {
                        mediaType = 'link';
                    } else if (firstMedia) {
                        mediaType = firstMedia.type;
                    }

                    events.push({
                        id: post.id,
                        type: post.isReel ? 'reel' : 'post',
                        title: post.content?.substring(0, 50) || 'Untitled',
                        scheduledTime: post.scheduledTime,
                        publishedAt: post.createdAt,
                        status: (post.status as CalendarEvent['status']) || 'published',
                        platform: [post.platform],
                        media: post.media,
                        mediaType,
                        permalink: post.permalink,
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

                    // Build media từ story.mediaUrls
                    const storyMedia = story.mediaUrls?.map((url: string) => ({
                        type: 'image' as const,
                        url,
                        thumbnailUrl: story.thumbnailUrl || url
                    })) || [];

                    events.push({
                        id: story.id,
                        type: 'story',
                        title: 'Story',
                        scheduledTime: story.scheduledTime,
                        status: story.status,
                        platform: platforms.length ? platforms : ['facebook'],
                        media: storyMedia.length > 0 ? storyMedia : undefined
                    });
                }
            } catch (err: any) {
                console.error('Error fetching scheduled stories for calendar:', err.message);
            }

            if (includePublished) {
                for (const account of accounts) {
                    try {
                        if (account.provider === 'facebook_page' && account.providerId && account.accessToken) {
                            const fbStories = await facebookService.getPageStories(account.providerId, account.accessToken);
                            for (const story of fbStories) {
                                const creationTime = story.creation_time;
                                if (!creationTime) continue;
                                const mediaDetails = await facebookService.getMediaByMediaId(story.media_type?.toLowerCase(), story.media_id, account.accessToken);
                                const storyTime = new Date(mediaDetails?.created_time || creationTime);
                                if (isNaN(storyTime.getTime()) || storyTime < startOfMonth || storyTime > endOfMonth) continue;
                                if (story.status && story.status !== 'published') continue;
                                const mediaUrl = story.source || mediaDetails?.source || (story.media_type === 'video' ? undefined : story.url);
                                const thumbnailUrl = mediaDetails?.picture || story.url; // Use story.url (permalink/thumb) as fallback if no picture
                                // Extract Insights
                                let insights = undefined;
                                if (story.story_insights?.data) {
                                    const metrics = story.story_insights.data.reduce((acc: any, curr: any) => {
                                        acc[curr.name] = curr.values?.[0]?.value || 0;
                                        return acc;
                                    }, {});

                                    insights = {
                                        views: metrics.impressions || 0,
                                        reach: metrics.reach || 0,
                                        interactions: (metrics.replies || 0) + (metrics.taps_forward || 0) + (metrics.taps_back || 0),
                                        clicks: metrics.taps_forward || 0, // treating taps as some form of engagement
                                        generated_time: new Date()
                                    };
                                }

                                if (!mediaUrl && !mediaDetails) continue; // Skip if no media found at all

                                events.push({
                                    id: `fb_story_${story.post_id || story.media_id}`,
                                    type: 'story',
                                    title: 'Facebook Story',
                                    publishedAt: storyTime,
                                    status: 'published',
                                    platform: ['facebook'],
                                    media: [{
                                        type: (story.media_type?.toLowerCase() === 'video' ? 'video' : 'image') as 'image' | 'video',
                                        url: mediaUrl || story.url, // Fallback to story.url (permalink) strictly as last resort to avoid empty
                                        thumbnailUrl: thumbnailUrl
                                    }],
                                    mediaType: story.media_type?.toLowerCase() === 'video' ? 'video' : 'image', // Normalize to simple types
                                    permalink: story.url,
                                    account: {
                                        id: account.id || account.providerId,
                                        name: account.name,
                                        avatarUrl: account.avatar
                                    },
                                    accountName: account.name,
                                    insights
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
                                    media: story.media_url ? [{
                                        type: (story.media_type === 'VIDEO' ? 'video' : 'image') as 'image' | 'video',
                                        url: story.media_url,
                                        thumbnailUrl: story.thumbnail_url || story.media_url
                                    }] : undefined,
                                    mediaType: story.media_type === 'VIDEO' ? 'video' : 'image',
                                    permalink: story.permalink,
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