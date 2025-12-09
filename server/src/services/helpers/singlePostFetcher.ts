import { facebookService } from '../platforms/meta/facebook';
import { instagramPostsService } from '../platforms/meta/instagram';
import { googleService } from '../platforms/google/google.service';

export interface SinglePostResult {
  postData: any;
  found: boolean;
}

export const singlePostFetcher = {
  async fetchFacebookPost(postId: string, account: any, userId: string): Promise<SinglePostResult> {
    try {
      const fbPost = await facebookService.getPost(postId, account.accessToken);
      if (!fbPost) return { postData: null, found: false };

      const postData = {
        id: `fb_${fbPost.id}`,
        userId,
        content: fbPost.message || fbPost.story || '',
        mediaUrl: fbPost.full_picture,
        mediaUrls: fbPost.attachments?.data?.[0]?.media?.image?.src
          ? [fbPost.attachments.data[0].media.image.src]
          : (fbPost.full_picture ? [fbPost.full_picture] : []),
        link: fbPost.permalink_url,
        scheduledTime: fbPost.scheduled_publish_time ? new Date(fbPost.scheduled_publish_time * 1000) : undefined,
        status: fbPost.is_published ? 'PUBLISHED' : 'SCHEDULED',
        platform: 'facebook',
        socialAccountIds: [account.id],
        createdAt: new Date(fbPost.created_time),
        updatedAt: fbPost.updated_time ? new Date(fbPost.updated_time) : new Date(fbPost.created_time),
        account: {
          id: account.id,
          name: account.name,
          avatar: account.avatar
        },
        engagement: {
          totalReactions: fbPost.reactions?.summary?.total_count || 0,
          totalLikes: fbPost.likes?.summary?.total_count || 0,
          totalComments: fbPost.comments?.summary?.total_count || 0,
          totalShares: fbPost.shares?.count || 0,
          reactionsBreakdown: {
            like: fbPost.reactions_like?.summary?.total_count || 0,
            love: fbPost.reactions_love?.summary?.total_count || 0,
            care: fbPost.reactions_care?.summary?.total_count || 0,
            haha: fbPost.reactions_haha?.summary?.total_count || 0,
            wow: fbPost.reactions_wow?.summary?.total_count || 0,
            sad: fbPost.reactions_sad?.summary?.total_count || 0,
            angry: fbPost.reactions_angry?.summary?.total_count || 0
          }
        },
        comments: fbPost.comments?.data?.map((c: any) => ({
          id: c.id,
          message: c.message,
          createdAt: c.created_time,
          likeCount: c.like_count || 0,
          from: c.from ? {
            id: c.from.id,
            name: c.from.name,
            picture: c.from.picture?.data?.url
          } : undefined
        })) || [],
        isHidden: fbPost.is_hidden || false,
        videoUrl: fbPost.source,
        thumbnailUrl: fbPost.full_picture,
        mediaType: fbPost.source || fbPost.status_type === 'added_video' ? 'video' : 'image',
        author: fbPost.from ? {
          id: fbPost.from.id,
          name: fbPost.from.name,
          picture: fbPost.from.picture?.data?.url
        } : undefined
      };

      return { postData, found: true };
    } catch (error: any) {
      console.error(`[fetchFacebookPost] Error:`, error.message);
      return { postData: null, found: false };
    }
  },

  async fetchInstagramPost(mediaId: string, accounts: any[], userId: string): Promise<SinglePostResult> {
    for (const account of accounts) {
      if (account.provider !== 'instagram_business') continue;

      try {
        const igMedia = await instagramPostsService.getInstagramPost(mediaId, account.accessToken);

        if (igMedia) {
          const postData = {
            id: `ig_${igMedia.id}`,
            userId,
            content: igMedia.caption || '',
            mediaUrl: igMedia.media_url || igMedia.thumbnail_url,
            mediaUrls: igMedia.children?.data?.map((child: any) =>
              child.media_url || child.thumbnail_url
            ) || (igMedia.media_url ? [igMedia.media_url] : []),
            link: igMedia.permalink,
            status: 'PUBLISHED',
            platform: 'instagram',
            socialAccountIds: [account.id],
            createdAt: new Date(igMedia.timestamp),
            updatedAt: new Date(igMedia.timestamp),
            account: {
              id: account.id,
              name: account.name,
              avatar: account.avatar,
              username: account.username
            },
            engagement: {
              totalReactions: igMedia.like_count || 0,
              totalLikes: igMedia.like_count || 0,
              totalComments: igMedia.comments_count || 0,
              totalShares: 0
            },
            isReel: igMedia.media_type === 'VIDEO' || igMedia.media_product_type === 'REELS',
            thumbnailUrl: igMedia.thumbnail_url,
            mediaType: (igMedia.media_type === 'VIDEO' || igMedia.media_product_type === 'REELS') ? 'video' : 'image'
          };

          return { postData, found: true };
        }
      } catch (error) {
        continue;
      }
    }

    return { postData: null, found: false };
  },

  async fetchGooglePost(postName: string, account: any, userId: string): Promise<SinglePostResult> {
    try {
      const googlePost = await googleService.getPost(postName, account.accessToken);
      if (!googlePost) return { postData: null, found: false };

      const postData = {
        id: `google_${googlePost.name}`,
        userId,
        content: googlePost.summary || '',
        mediaUrl: googlePost.media?.[0]?.sourceUrl,
        mediaUrls: googlePost.media?.map((m: any) => m.sourceUrl) || [],
        link: googlePost.callToAction?.url,
        status: 'PUBLISHED',
        platform: 'google',
        socialAccountIds: [account.id],
        createdAt: new Date(googlePost.createTime),
        updatedAt: new Date(googlePost.updateTime),
        account: {
          id: account.id,
          name: account.name
        }
      };

      return { postData, found: true };
    } catch (error: any) {
      console.error(`[fetchGooglePost] Lỗi:`, error.message);
      return { postData: null, found: false };
    }
  }
};