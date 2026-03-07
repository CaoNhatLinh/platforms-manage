/**
 * Content Type Strategy Interface
 *
 * Strategy Pattern cho publishing các loại content khác nhau
 * Tuân thủ Open/Closed Principle - Thêm content type mới không cần sửa code cũ
 */

import { IPlatformAdapter } from '../../../domain/ports/IPlatformAdapter';
import { Media } from '../../../domain/value-objects/Media';
import { PostContent } from '../../../domain/value-objects/PostContent';

export interface PublishOptions {
  type?: 'post' | 'reel' | 'story';
  scheduledTime?: Date | null;
  providerId: string;
  title?: string;
  privacyLevel?: string;
  accessToken: string;
  content: PostContent;
  media: Media[];
  platformOptions?: any; // Generic container for platform specific options
  postId?: string;
  publishAttempt?: number;
  requestId: string;
  businessId: string;
}

export interface IContentTypeStrategy {
  /**
   * Check if strategy can handle this content type
   */
  canHandle(type: string): boolean;

  /**
   * Publish content using the appropriate adapter method
   */
  publish(adapter: IPlatformAdapter, options: PublishOptions): Promise<{ id: string }>;
}
