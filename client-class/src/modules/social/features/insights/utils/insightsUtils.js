import { MS_PER_DAY } from '../../../constants/time';

export var PREFERRED_METRIC_ORDER = [
  'views',
  'reach',
  'interactions',
  'engagement',
  'followers',
];
export var TOP_CONTENT_LIMIT = 10;
export var INSTAGRAM_MAX_RANGE_DAYS = 30;

/**
 * Human-readable label for a metric key.
 * @param {string} metric
 * @returns {string}
 */
export function getMetricLabel(metric) {
  var labels = {
    views: 'Views',
    interactions: 'Interactions',
    engagement: 'Engagement',
    reach: 'Reach',
    impressions: 'Impressions',
    follows: 'Follows',
    followers: 'Followers',
    threeSecondViews: '3-Second Views',
    watchTime: 'Watch Time',
    profileViews: 'Profile Views',
  };
  return labels[metric] || metric;
}

/**
 * Determine the period string based on date range.
 * @param {Date|null} startDate
 * @param {Date|null} endDate
 * @returns {string}
 */
export function getPeriod(startDate, endDate) {
  if (!startDate || !endDate) return 'day';
  var diffDays = Math.ceil((endDate - startDate) / MS_PER_DAY);
  if (diffDays <= 1) return 'day';
  if (diffDays <= 7) return 'week';
  return 'days_28';
}

/**
 * Title string for the top-content grid based on active content tab.
 * @param {string} activeContentTab
 * @returns {string}
 */
export function getTopContentTitle(activeContentTab) {
  var titles = {
    all: 'Top content by views',
    posts: 'Top posts by views',
    stories: 'Top stories by views',
    reels: 'Top reels by views',
  };
  return titles[activeContentTab] || 'Top content by views';
}

/**
 * Build interaction chart data from metrics.dailyInteractions for Instagram.
 * @param {Object|null} metrics
 * @returns {Array}
 */
export function buildInteractionsChartData(metrics) {
  if (!metrics || !metrics.dailyInteractions) return [];

  var dailyInteractions = metrics.dailyInteractions;
  var likes = dailyInteractions.likes;
  var comments = dailyInteractions.comments;
  var shares = dailyInteractions.shares;
  var saves = dailyInteractions.saves;
  var replies = dailyInteractions.replies;

  var baseData = likes || [];
  return baseData.map(function (item, idx) {
    var d = new Date(item.date);
    var dateStr =
      d.getDate().toString().padStart(2, '0') +
      '/' +
      (d.getMonth() + 1).toString().padStart(2, '0');
    return {
      date: dateStr,
      likes: item.value || 0,
      comments: comments && comments[idx] ? comments[idx].value || 0 : 0,
      shares: shares && shares[idx] ? shares[idx].value || 0 : 0,
      saves: saves && saves[idx] ? saves[idx].value || 0 : 0,
      replies: replies && replies[idx] ? replies[idx].value || 0 : 0,
    };
  });
}

/**
 * Map raw profileData + activeAccount into a normalized profile object.
 * @param {Object|null} profileData
 * @param {Object|null} activeAccount
 * @param {string} platform
 * @returns {Object|null}
 */
export function mapProfileData(profileData, activeAccount, platform) {
  if (profileData) {
    return {
      name: profileData.name,
      username: profileData.username,
      avatar: profileData.avatarUrl,
      description: profileData.about,
      followers: profileData.followersCount,
      following: profileData.followingCount,
      postsCount: profileData.postCount || profileData.media_count,
      pageLikes: profileData.fanCount,
      platform: platform,
      website: profileData.website,
    };
  }
  if (activeAccount) {
    return {
      name: activeAccount.name,
      username: activeAccount.username,
      avatar: activeAccount.avatar || activeAccount.picture,
      platform: platform,
    };
  }
  return null;
}
