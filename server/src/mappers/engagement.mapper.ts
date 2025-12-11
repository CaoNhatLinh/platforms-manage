/**
 * Engagement Mapper
 * Maps raw engagement data to DTOs
 */

import { PostEngagementDTO } from '../types/dtos/post.dto';

export const engagementMapper = {
    /**
     * Map Facebook engagement to DTO
     */
    fromFacebook(post: any): PostEngagementDTO {
        return {
            likes: post.reactions?.summary?.total_count || post.likes?.summary?.total_count || 0,
            comments: post.comments?.summary?.total_count || 0,
            shares: post.shares?.count || 0,
            reactionsBreakdown: {
                like: post.reactions_like?.summary?.total_count || 0,
                love: post.reactions_love?.summary?.total_count || 0,
                care: post.reactions_care?.summary?.total_count || 0,
                haha: post.reactions_haha?.summary?.total_count || 0,
                wow: post.reactions_wow?.summary?.total_count || 0,
                sad: post.reactions_sad?.summary?.total_count || 0,
                angry: post.reactions_angry?.summary?.total_count || 0
            }
        };
    },

    /**
     * Map Instagram engagement to DTO
     */
    fromInstagram(media: any): PostEngagementDTO {
        return {
            likes: media.like_count || 0,
            comments: media.comments_count || 0,
            shares: 0, // Instagram doesn't expose shares
            saves: media.saved || 0
        };
    },

    /**
     * Map Google engagement to DTO (minimal)
     */
    fromGoogle(post: any): PostEngagementDTO {
        return {
            likes: 0,
            comments: 0,
            shares: 0
        };
    },

    /**
     * Calculate total engagement
     */
    calculateTotal(engagement: PostEngagementDTO): number {
        return (engagement.likes || 0) +
            (engagement.comments || 0) +
            (engagement.shares || 0) +
            (engagement.saves || 0);
    }
};
