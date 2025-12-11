/**
 * Number and Text Formatting Utilities
 * Functions for formatting numbers, currency, and text
 */

/**
 * Format number to K/M notation
 * @param {number} num - Number to format
 * @returns {string} - Formatted number (e.g., "1.5K", "2.3M")
 */
export const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
    if (num >= 1000) return (num / 1000).toFixed(1) + "K";
    if (!num) return "0";
    return num.toLocaleString();
};

/**
 * Format engagement numbers (alias for formatNumber)
 * @param {number} num - Number to format
 * @returns {string} - Formatted string (e.g., "1.2K", "3.4M")
 */
export const formatEngagement = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
    if (num >= 1000) return (num / 1000).toFixed(1) + "K";
    if (!num) return "0";
    return num.toLocaleString();
};

/**
 * Format compact number (shorter version)
 * @param {number} num - Number to format
 * @returns {string} - Compact formatted number
 */
export const formatCompactNumber = (num) => {
    if (!num && num !== 0) return 'N/A';
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
};

/**
 * Format percentage
 * @param {number} val - Value between 0-100
 * @param {number} decimals - Number of decimal places (default: 1)
 * @returns {string} - Formatted percentage (e.g., "45.2%")
 */
export const formatPercentage = (val, decimals = 1) => {
    if (val === null || val === undefined) return "0%";
    return `${Number(val).toFixed(decimals)}%`;
};

/**
 * Format time duration
 * @param {number} seconds - Duration in seconds
 * @returns {string} - Formatted duration (e.g., "2:35", "1:05:23")
 */
export const formatDuration = (seconds) => {
    if (!seconds || seconds < 0) return "0:00";
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
};

/**
 * Truncate text with ellipsis
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} - Truncated text
 */
export const truncateText = (text, maxLength = 100) => {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
};

/**
 * Check if value is not empty
 * @param {any} value - Value to check
 * @returns {boolean} - True if not empty
 */
export const isNotEmpty = (value) => {
    return !!value && value.trim().length > 0;
};
