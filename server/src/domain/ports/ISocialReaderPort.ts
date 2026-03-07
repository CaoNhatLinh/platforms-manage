import { Post, PostStatus } from '../entities/Post';
import { Story } from '../entities/Story';

interface SocialPostQueryOptions {
  userId: string;
  accountId?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  afterCursor?: string;
  status?: PostStatus[];
}

interface SocialStoryQueryOptions {
  userId: string;
  accountId?: string;
  limit?: number;
  exchangeHistory?: boolean;
}

interface ISocialReaderPort {
  getPosts(accessToken: string, options: SocialPostQueryOptions): Promise<Post[]>;
  getPost(accessToken: string, postId: string): Promise<Post>;
  getStories(accessToken: string, options: SocialStoryQueryOptions): Promise<Story[]>;
}

export { ISocialReaderPort, SocialPostQueryOptions, SocialStoryQueryOptions };
