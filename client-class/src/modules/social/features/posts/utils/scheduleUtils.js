/**
 * Schedule Utilities
 * 
 * Helper functions for schedule calculations (moved from backend)
 */
import { addDays, addWeeks, addMonths } from 'date-fns';

/**
 * Convert repeat config to array of schedule times
 * 
 * @param {Date|string} baseDate - First schedule date
 * @param {string} frequency - 'daily' | 'weekly' | 'monthly'
 * @param {number} count - Number of occurrences (1-50)
 * @returns {Date[]} Array of Date objects
 */
export const repeatToScheduleTimes = (baseDate, frequency, count) => {
    const base = new Date(baseDate);
    const times = [base];

    const addInterval = {
        daily: addDays,
        weekly: addWeeks,
        monthly: addMonths
    };

    const addFn = addInterval[frequency] || addWeeks;

    for (let i = 1; i < count; i++) {
        times.push(addFn(base, i));
    }

    return times;
};

/**
 * Combine all schedule sources into single array
 * 
 * @param {Object} options
 * @param {Array} options.aiSuggestions - AI suggested times [{datetime, selected}]
 * @param {Array} options.manualSchedules - Manual entries [{date, time}]
 * @param {Object|null} options.repeatConfig - {baseDate, frequency, count}
 * @returns {Date[]} Sorted array of unique schedule times
 */
export const combineScheduleSources = ({
    aiSuggestions = [],
    manualSchedules = [],
    repeatConfig = null
}) => {
    const allDates = [];

    // From AI suggestions (selected only)
    aiSuggestions
        .filter(s => s.selected)
        .forEach(s => allDates.push(new Date(s.datetime)));

    // From manual entries
    manualSchedules.forEach(s => {
        if (s.date && s.time) {
            allDates.push(new Date(`${s.date}T${s.time}`));
        }
    });

    // From repeat config (if provided and no other selections)
    if (repeatConfig && repeatConfig.baseDate && allDates.length === 0) {
        const repeatDates = repeatToScheduleTimes(
            repeatConfig.baseDate,
            repeatConfig.frequency,
            repeatConfig.count
        );
        allDates.push(...repeatDates);
    }

    // Sort and deduplicate
    const uniqueTimes = [...new Set(allDates.map(d => d.getTime()))];
    return uniqueTimes.sort((a, b) => a - b).map(t => new Date(t));
};

/**
 * Format schedule times for display
 * 
 * @param {Date[]} times 
 * @returns {string} e.g. "Jan 17, 14:00 + 2 more"
 */
export const formatSchedulePreview = (times) => {
    if (!times || times.length === 0) return 'No schedule';
    if (times.length === 1) {
        return times[0].toLocaleString();
    }
    return `${times[0].toLocaleString()} + ${times.length - 1} more`;
};
