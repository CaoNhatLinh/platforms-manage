import { ValidationResult } from '@domain/ports/IPlatformAdapter';
import { Media } from '@domain/value-objects/Media';
import { PostContent } from '@domain/value-objects/PostContent';

import { IG_CONSTANTS } from './constants';

export class InstagramHelpers {
  public static validateContent(content: PostContent, media: Media[]): ValidationResult {
    if (content.length() > IG_CONSTANTS.MAX_CAPTION_LENGTH) {
      return { isValid: false, canSkip: false, reason: 'Caption exceeds limit' };
    }
    if (media.length === 0) {
      return { isValid: false, canSkip: false, reason: 'Media processing required' };
    }
    return { isValid: true, canSkip: false, reason: null };
  }

  public static isVideoUrl(url: string): boolean {
    return (
      url.match(/\.(mp4|mov|avi|wmv|flv|mkv)$/i) !== null ||
      url.includes('/videos/') ||
      url.includes('/reel/')
    );
  }

  public static roundToMidnight(ts: number): number {
    const date = new Date(ts * 1000);
    date.setUTCHours(0, 0, 0, 0);
    return Math.floor(date.getTime() / 1000);
  }

  public static generateFullChart(
    rawData: any[],
    metricName: string,
    internalName: string,
    since: number,
    until: number
  ): { date: string; value: number }[] {
    const metricData = rawData.find((x) => x.name === internalName);
    const valuesMap = new Map<string, number>();

    metricData?.values?.forEach((v: any) => {
      const timeStr = v.end_time || v.timestamp;
      if (!timeStr) {
        return;
      }

      const d = new Date(timeStr);
      d.setUTCHours(d.getUTCHours() - 1);
      const dateKey = d.toISOString().split('T')[0];
      valuesMap.set(dateKey, v.value || 0);
    });

    const points: { date: string; value: number }[] = [];
    let currTs = this.roundToMidnight(since);
    const endTs = this.roundToMidnight(until);

    while (currTs <= endTs) {
      const dateStr = new Date(currTs * 1000).toISOString().split('T')[0];
      points.push({
        date: dateStr,
        value: valuesMap.get(dateStr) || 0,
      });
      currTs += 86400;
    }
    return points;
  }

  public static isVideoMedia(mediaType: string, productType?: string): boolean {
    return mediaType === 'VIDEO' || productType === 'REELS';
  }

  public static getInsightType(mediaType: string, productType?: string): string {
    if (productType === 'STORY') {
      return 'STORY';
    }
    return productType === 'REELS' ? 'REELS' : mediaType;
  }

  public static buildMediaItems(igMedia: {
    media_type: string;
    media_product_type?: string;
    media_url?: string;
    thumbnail_url?: string;
    children?: { data: any[] };
  }): { type: 'video' | 'image'; url: string; thumbnailUrl?: string }[] {
    const media: { type: 'video' | 'image'; url: string; thumbnailUrl?: string }[] = [];
    const isVideo = this.isVideoMedia(igMedia.media_type, igMedia.media_product_type);

    if (igMedia.children?.data) {
      igMedia.children.data.forEach((child) => {
        media.push({
          type: child.media_type === 'VIDEO' ? 'video' : 'image',
          url: child.media_url || child.thumbnail_url || '',
          thumbnailUrl: child.thumbnail_url || child.media_url,
        });
      });
    } else if (igMedia.media_url) {
      media.push({
        type: isVideo ? 'video' : 'image',
        url: igMedia.media_url || '',
        thumbnailUrl: igMedia.thumbnail_url || igMedia.media_url,
      });
    }
    return media;
  }
}
