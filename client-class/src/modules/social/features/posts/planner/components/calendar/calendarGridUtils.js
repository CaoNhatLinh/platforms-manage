import { format } from 'date-fns';
import { DATE_FORMATS } from '../../../../../constants/dateFormats';

export var HOVER_DELAY_MS = 1500;
export var MIN_POST_SCHEDULE_OFFSET_MS = 10 * 60 * 1000;
export var MIN_STORY_SCHEDULE_OFFSET_MS = 20 * 60 * 1000;
export var MAX_SCHEDULE_OFFSET_MS = 29 * 24 * 60 * 60 * 1000;
export var MAX_VISIBLE_POSTS_MONTH = 3;
export var TOAST_DURATION_LONG = 5000;

/**
 * Map a calendar API event to a normalised post object.
 * Used by both week and month data-fetching to avoid duplication.
 *
 * @param {Object} event — raw API event
 * @returns {Object} normalised post
 */
export function mapEventToPost(event) {
  return {
    id: event.id,
    content: event.title || '',
    type: event.type,
    status: event.status,
    platform: event.platform && event.platform[0] ? event.platform[0] : 'facebook',
    platforms: event.platform,
    scheduledTime: event.scheduledTime,
    createdAt: event.publishedAt || event.scheduledTime,
    media: event.media,
    account: event.account,
    accountName: event.accountName || (event.account && event.account.name) || undefined,
    permalink: event.permalink,
    sharedLink: event.sharedLink,
    thumbnailUrl: event.thumbnailUrl,
    mediaUrl: event.thumbnailUrl,
    mediaUrls: event.mediaUrls || [],
    mediaType: event.mediaType,
    isReel: event.type === 'reel',
    isStory: event.type === 'story',
  };
}

/**
 * Merge new posts into existing array, deduplicating by id.
 * @param {Array} existing
 * @param {Array} incoming
 * @returns {Array}
 */
export function mergeUniquePosts(existing, incoming) {
  var merged = existing.concat(incoming);
  var map = new Map();
  for (var i = 0; i < merged.length; i++) {
    map.set(merged[i].id, merged[i]);
  }
  return Array.from(map.values());
}

/**
 * Build an accountMap (id → account) from an accounts array.
 * @param {Array} accounts
 * @returns {Object}
 */
export function buildAccountMap(accounts) {
  var map = {};
  if (!accounts) return map;
  for (var i = 0; i < accounts.length; i++) {
    var acc = accounts[i];
    var id = acc.id || acc.providerId || acc._id;
    if (id) map[id] = acc;
  }
  return map;
}

/**
 * Group posts by date string (yyyy-MM-dd).
 * @param {Array} posts
 * @returns {Object} dateStr → posts[]
 */
export function groupPostsByDate(posts) {
  var map = {};
  for (var i = 0; i < posts.length; i++) {
    var post = posts[i];
    var dateStr = format(new Date(post.scheduledTime || post.createdAt), DATE_FORMATS.ISO_DATE);
    if (!map[dateStr]) map[dateStr] = [];
    map[dateStr].push(post);
  }
  return map;
}
