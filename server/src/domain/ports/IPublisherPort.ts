import { Media } from '../value-objects/Media';
import { Platform } from '../value-objects/Platform';
import { PostContent } from '../value-objects/PostContent';
import { ScheduledTime } from '../value-objects/ScheduledTime';

interface PublishCommand {
  readonly content: PostContent;
  readonly media: Media[];
  readonly scheduledTime: ScheduledTime | null;
  readonly accessToken: string;
  readonly targetId: string;
  readonly platformSpecific?: Record<string, unknown>;
  // OPTIONAL METADATA
  readonly postId?: string;
  readonly publishAttempt?: number;
}

interface PublishResult {
  readonly platformPostId: string;
  readonly permalink: string | null;
  readonly publishedAt: Date;
}

interface ValidationResult {
  readonly isValid: boolean;
  readonly canSkip: boolean;
  readonly reason: string | null;
}

interface IPublisherPort {
  readonly platform: Platform;
  publish(command: PublishCommand, requestId: string, businessId: string): Promise<PublishResult>;
  validateContent(content: PostContent, media: Media[]): ValidationResult;
}

export {
  IPublisherPort,
  PublishCommand,
  PublishResult,
  ValidationResult
};
