/**
 * Date Utilities
 * Consolidated date formatting and manipulation functions
 */

import { format, formatDistanceToNow, isToday, isYesterday, isTomorrow } from 'date-fns';

/**
 * Format post date (short format)
 * @param {Date|string} date - Date to format
 * @returns {string} - Formatted date (e.g., "Dec 11")
 */
export const formatPostDate = (date) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);
    return format(dateObj, 'MMM d');
};

/**
 * Format post time
 * @param {Date|string} date - Date to format
 * @returns {string} - Formatted time (e.g., "3:30 PM")
 */
export const formatPostTime = (date) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);
    return format(dateObj, 'h:mm a');
};

/**
 * Format post date and time
 * @param {Date|string} date - Date to format
 * @returns {string} - Formatted date and time (e.g., "Dec 11, 3:30 PM")
 */
export const formatPostDateTime = (date) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);
    return format(dateObj, 'MMM d, h:mm a');
};

/**
 * Format full date and time
 * @param {Date|string} date - Date to format
 * @returns {string} - Full formatted date and time (e.g., "December 11, 2024 at 3:30 PM")
 */
export const formatFullDateTime = (date) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);
    return format(dateObj, "MMMM d, yyyy 'at' h:mm a");
};

/**
 * Format relative time (e.g., "2 hours ago")
 * @param {Date|string} date - Date to format
 * @returns {string} - Relative time string
 */
export const formatRelativeTime = (date) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);
    return formatDistanceToNow(dateObj, { addSuffix: true });
};

/**
 * Get smart date label (Today, Yesterday, Tomorrow, or formatted date)
 * @param {Date|string} date - Date to format
 * @returns {string} - Smart date label
 */
export const getSmartDateLabel = (date) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);

    if (isToday(dateObj)) return 'Today';
    if (isYesterday(dateObj)) return 'Yesterday';
    if (isTomorrow(dateObj)) return 'Tomorrow';

    return format(dateObj, 'MMM d, yyyy');
};

/**
 * Format date for datetime-local input
 * @param {Date|string} date - Date to format
 * @returns {string} - Formatted date for input (YYYY-MM-DDTHH:MM)
 */
export const formatForDatetimeInput = (date) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);
    return new Date(dateObj.getTime() - (dateObj.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
};

/**
 * Ensure value is a Date object
 * @param {Date|string} date - Date value
 * @returns {Date} - Date object
 */
export const ensureDate = (date) => {
    if (!date) return new Date();
    return date instanceof Date ? date : new Date(date);
};

/**
 * Calculate date range based on period
 * @param {string} period - Period type (day, week, days_28)
 * @returns {Object} - Object containing startDate and endDate ISO strings
 */
export const getDateRange = (period) => {
    const now = new Date();
    let startDate = new Date();

    if (period === "day") startDate.setDate(now.getDate() - 1);
    else if (period === "week") startDate.setDate(now.getDate() - 7);
    else startDate.setDate(now.getDate() - 28);

    return { startDate: startDate.toISOString(), endDate: now.toISOString() };
};

/**
 * Get date presets for insights date picker
 * @returns {Array} - Array of preset objects with label and value
 */
export const getDatePresets = () => {
    return [
        { label: 'Today', value: 'today' },
        { label: 'Yesterday', value: 'yesterday' },
        { label: 'Last 7 days', value: 'last_7_days' },
        { label: 'Last 14 days', value: 'last_14_days' },
        { label: 'Last 28 days', value: 'last_28_days' },
        { label: 'Last 90 days', value: 'last_90_days' },
        { label: 'This month', value: 'this_month' },
        { label: 'Last month', value: 'last_month' },
        { label: 'Custom', value: 'custom' }
    ];
};

/**
 * Calculate date range from preset value
 * @param {string} preset - Preset value (today, yesterday, last_7_days, etc.)
 * @returns {Object} - Object containing startDate and endDate as Date objects
 */
export const calculateDateRange = (preset) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let startDate = new Date(today);
    let endDate = new Date(today);
    endDate.setHours(23, 59, 59, 999);

    switch (preset) {
        case 'today':
            break;
        case 'yesterday':
            startDate.setDate(startDate.getDate() - 1);
            endDate = new Date(startDate);
            endDate.setHours(23, 59, 59, 999);
            break;
        case 'last_7_days':
            startDate.setDate(startDate.getDate() - 6);
            break;
        case 'last_14_days':
            startDate.setDate(startDate.getDate() - 13);
            break;
        case 'last_28_days':
            startDate.setDate(startDate.getDate() - 27);
            break;
        case 'last_90_days':
            startDate.setDate(startDate.getDate() - 89);
            break;
        case 'this_month':
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            break;
        case 'last_month':
            startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            endDate = new Date(now.getFullYear(), now.getMonth(), 0);
            endDate.setHours(23, 59, 59, 999);
            break;
        default:
            startDate.setDate(startDate.getDate() - 27);
    }

    return { startDate, endDate };
};

/**
 * Format date using pattern
 * @param {Date|string} date - Date to format
 * @param {string} pattern - Format pattern
 * @returns {string} - Formatted string
 */
export const formatDate = (date, pattern = 'MMM d, yyyy') => {
    if (!date) return '';
    return format(ensureDate(date), pattern);
};

/**
 * Format date range
 * @param {Date|string} start - Start date
 * @param {Date|string} end - End date
 * @returns {string} - Formatted range (e.g. "Dec 1 - Dec 7, 2024")
 */
export const formatDateRange = (start, end) => {
    if (!start || !end) return '';
    const startDate = ensureDate(start);
    const endDate = ensureDate(end);

    if (startDate.getFullYear() !== endDate.getFullYear()) {
        return `${format(startDate, 'MMM d, yyyy')} - ${format(endDate, 'MMM d, yyyy')}`;
    }

    return `${format(startDate, 'MMM d')} - ${format(endDate, 'MMM d, yyyy')}`;
};
