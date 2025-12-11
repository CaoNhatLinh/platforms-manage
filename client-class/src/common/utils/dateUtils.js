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
