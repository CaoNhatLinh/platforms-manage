/**
 * reelScheduleUtils.js
 * Pure scheduling utility functions extracted from ReelEditor.jsx.
 */

import { formatForDatetimeInput } from '../../../../utils/dateUtils';
import { MS_PER_DAY, MS_PER_HALF_DAY, MS_PER_WEEK } from '../../../../constants/time';

var MIN_SCHEDULE_OFFSET_MINUTES = 15;
var SCHEDULE_ROUND_MINUTES = 30;

export var AI_SUGGESTION_HOURS = [
  { hour: 9, label: 'Morning Peak' },
  { hour: 14, label: 'Afternoon' },
  { hour: 19, label: 'Evening Peak' },
];

/**
 * Get the next rounded half-hour for default scheduling.
 */
export function getDefaultScheduleTime() {
  var now = new Date();
  now.setHours(now.getHours() + 1);

  var minutes = now.getMinutes();
  if (minutes < SCHEDULE_ROUND_MINUTES) {
    now.setMinutes(SCHEDULE_ROUND_MINUTES, 0, 0);
  } else {
    now.setMinutes(0, 0, 0);
    now.setHours(now.getHours() + 1);
  }

  return formatForDatetimeInput(now);
}

/**
 * Get the minimum allowed schedule time (now + 15 minutes).
 */
export function getMinScheduleTime() {
  var now = new Date();
  now.setMinutes(now.getMinutes() + MIN_SCHEDULE_OFFSET_MINUTES);
  return formatForDatetimeInput(now);
}

/**
 * Generate AI schedule suggestions based on a day range.
 */
export function generateAiSuggestions(daysRange) {
  daysRange = daysRange || 1;
  var suggestions = [];
  var now = new Date();
  var startOfTomorrow = new Date(now);
  startOfTomorrow.setDate(now.getDate() + 1);
  startOfTomorrow.setHours(9, 0, 0, 0);

  for (var day = 0; day < daysRange; day++) {
    var baseDate = new Date(startOfTomorrow);
    baseDate.setDate(startOfTomorrow.getDate() + day);

    AI_SUGGESTION_HOURS.forEach(function (entry) {
      var suggestionTime = new Date(baseDate);
      suggestionTime.setHours(entry.hour, 0, 0, 0);
      if (suggestionTime > now) {
        suggestions.push({
          datetime: suggestionTime.toISOString(),
          selected: false,
        });
      }
    });
  }

  return suggestions;
}

/**
 * Apply group schedule to reels array.
 * Returns updated reelsByTab object.
 *
 * @param {Object} reelsByTab - current reels by tab
 * @param {string} activeTab - current active tab key
 * @param {string} groupScheduleType - 'draft' | 'onePerDay' | 'twoPerDay' | 'onePerWeek'
 * @param {string} groupFirstPostTime - datetime-local string for first post
 * @param {Set} selectedReelIds - set of selected reel IDs (empty means apply to all)
 */
export function applyGroupSchedule(
  reelsByTab,
  activeTab,
  groupScheduleType,
  groupFirstPostTime,
  selectedReelIds,
) {
  var tabKey = activeTab === 'original' ? 'original' : activeTab;
  var reels = reelsByTab[tabKey] || [];
  var selectionAvailable = selectedReelIds.size > 0;

  if (reels.length === 0) return reelsByTab;

  var updateItem = function (item, idx) {
    if (groupScheduleType === 'draft') {
      return Object.assign({}, item, { scheduleOption: 'draft', scheduledTime: null });
    }

    if (groupFirstPostTime) {
      var firstTime = new Date(groupFirstPostTime);
      var interval = MS_PER_DAY;

      if (groupScheduleType === 'twoPerDay') {
        interval = MS_PER_HALF_DAY;
      } else if (groupScheduleType === 'onePerWeek') {
        interval = MS_PER_WEEK;
      }

      var scheduledDate = new Date(firstTime.getTime() + interval * idx);
      return Object.assign({}, item, {
        scheduleOption: 'schedule',
        scheduledTime: formatForDatetimeInput(scheduledDate),
      });
    }
    return item;
  };

  var batchUpdate = function (list) {
    var selectedCount = 0;
    return list.map(function (reel) {
      if (selectionAvailable && !selectedReelIds.has(reel.id)) return reel;
      var updatedReel = updateItem(reel, selectedCount);
      selectedCount++;
      return updatedReel;
    });
  };

  var newReelsByTab = Object.assign({}, reelsByTab);

  if (activeTab === 'original') {
    newReelsByTab.original = batchUpdate(newReelsByTab.original);

    newReelsByTab.facebook = newReelsByTab.facebook.map(function (r, idx) {
      var updatedOriginal = newReelsByTab.original[idx];
      return Object.assign({}, r, {
        scheduleOption: updatedOriginal.scheduleOption,
        scheduledTime: updatedOriginal.scheduledTime,
      });
    });
    newReelsByTab.instagram = newReelsByTab.instagram.map(function (r, idx) {
      var updatedOriginal = newReelsByTab.original[idx];
      return Object.assign({}, r, {
        scheduleOption: updatedOriginal.scheduleOption,
        scheduledTime: updatedOriginal.scheduledTime,
      });
    });
    newReelsByTab.tiktok = newReelsByTab.tiktok.map(function (r, idx) {
      var updatedOriginal = newReelsByTab.original[idx];
      return Object.assign({}, r, {
        scheduleOption: updatedOriginal.scheduleOption,
        scheduledTime: updatedOriginal.scheduledTime,
      });
    });
  } else {
    newReelsByTab[tabKey] = batchUpdate(newReelsByTab[tabKey]);
  }

  return newReelsByTab;
}
