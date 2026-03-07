import { ScheduledTime } from '@domain/value-objects/ScheduledTime';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '@domain/errors';

import { FB_CONSTANTS } from './constants';

export class FacebookHelpers {
  public static validateScheduleLimit(scheduledTime: ScheduledTime | null): void {
    if (scheduledTime && !scheduledTime.isWithinFacebookLimit()) {
      throw new ValidationError(
        {
          requestId: '',
          businessId: '',
          platform: 'facebook',
          action: 'validate_schedule_limit',
          metadata: { maxDays: FB_CONSTANTS.MAX_SCHEDULE_DAYS, scheduledTime: scheduledTime.toString() },
        },
        `Facebook limit: ${FB_CONSTANTS.MAX_SCHEDULE_DAYS} days`
      );
    }
  }

  public static buildFeedPayload(
    message: string,
    link: string | undefined,
    attachedMediaIds: string[] | undefined,
    scheduledTime?: number,
    picture?: string,
    name?: string,
    caption?: string,
    idempotencyKey?: string
  ): any {
    let finalMessage = message;
    const payload: any = {};

    if (attachedMediaIds && attachedMediaIds.length > 0) {
      if (link) {
        finalMessage = finalMessage ? `${finalMessage}\n\n${link}` : link;
      }
      payload.attached_media = attachedMediaIds.map((id) => ({ media_fbid: id }));
    } else {
      if (link) {
        payload.link = link;
        payload.link = link;
        if (picture) {
          payload.picture = picture;
        }
        if (name) {
          payload.name = name;
        }
        if (caption) {
          payload.caption = caption;
        }
      }
    }

    payload.message = finalMessage;

    if (scheduledTime) {
      payload.published = false;
      payload.scheduled_publish_time = scheduledTime;
    }

    if (idempotencyKey) {
      payload.idempotency_key = idempotencyKey;
    }

    return payload;
  }

  public static buildUpdatePayload(command: {
    accessToken: string;
    message?: string;
    isHidden?: boolean;
    scheduledTime?: Date;
  }): any {
    const payload: any = { access_token: command.accessToken };
    if (command.message !== undefined) {
      payload.message = command.message;
    }
    if (command.isHidden !== undefined) {
      payload.is_hidden = command.isHidden;
    }
    if (command.scheduledTime) {
      payload.scheduled_publish_time = Math.floor(command.scheduledTime.getTime() / 1000);
    }
    return payload;
  }
}
