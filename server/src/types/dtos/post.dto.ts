
export interface PostEngagementDTO {
  shares?: number;
  likes?: number;
  comments?: number;
  saves?: number;
  views?: number;
  impressions?: number;
  reach?: number;
  engagement?: number; // Total engaged users (Facebook metric)
  clicks?: number; // Total clicks (Facebook metric)
  reactionsBreakdown?: {
    like: number;
    love: number;
    care: number;
    haha: number;
    wow: number;
    sad: number;
    angry: number;
  };
}

export interface PostAccountDTO {
  id?: string; // @deprecated - use providerId for identifying accounts in frontend
  internalId: string; // Internal Doc ID
  providerId: string; // Platform ID (Page ID, etc)
  name: string;
  avatarUrl?: string;
  avatar?: string;
  username?: string;
  platform?: string;
}
export interface MediaItemDTO {
  type: 'image' | 'video';
  url: string;
  thumbnailUrl?: string;
}

export interface CommentDTO {
  id: string;
  message: string;
  from: {
    name: string;
    id: string;
    picture?: string;
  };
  created_time: string;
  like_count?: number;
  comment_count?: number;
  replies?: {
    data: CommentDTO[];
  };
}

export interface PostDTO {
  id: string;
  userId: string;
  content: string;
  platform: 'facebook' | 'instagram' | 'google';
  account?: PostAccountDTO;
  status: 'published' | 'scheduled' | 'draft' | 'failed' | 'partial';
  approvalStatus?: 'none' | 'pending_approval' | 'approved' | 'rejected' | 'revision_requested';
  visibility?: string;
  mediaType: 'video' | 'image' | 'carousel' | 'text' | 'link';
  media?: MediaItemDTO[];
  embedLink?: string;
  permalink?: string;
  sharedLink?: string;
  isReel?: boolean;
  isStory?: boolean;
  reelTitle?: string;
  scheduledTime?: Date;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  engagement?: PostEngagementDTO;
  socialAccountIds?: string[];
  comments?: CommentDTO[];
  isHidden?: boolean;
  videoUrl?: string;
  author?: {
    id: string;
    name: string;
    picture?: string;
  };
  type?: 'story' | 'reel' | 'post'; // Distinguish between story, reel, and regular post
  originalPayload?: unknown; // Stores full request payload for re-edit
  hasFirstComment?: boolean;
  firstComment?: {
    text: string;
    posted: boolean;
    commentId?: string;
    media?: any[];
  };
}

export interface PostDetailDTO extends PostDTO {
  insights?: Record<string, unknown>; // Flexible structure for platform specific insights
  isExpired?: boolean;
}
