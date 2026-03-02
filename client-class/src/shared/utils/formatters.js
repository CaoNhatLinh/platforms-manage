/**
 * Number and Text Formatting Utilities
 * Centralized formatting logic for the application
 */

/* ---------------- NUMBER FORMATTING ---------------- */

/**
 * Format number to K/M notation
 * @param {number} num - Number to format
 * @returns {string} - Formatted number (e.g., "1.5K", "2.3M")
 */
export const formatNumber = (num) => {
    if (num === null || num === undefined) return '0';
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + "M";
    if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + "K";
    return num.toLocaleString();
};

/**
 * Format compact number (alias)
 */
export const formatCompactNumber = formatNumber;
export const formatEngagement = formatNumber;

/**
 * Format percentage
 * @param {number} val - Value between 0-100
 * @param {number} decimals - Number of decimal places
 * @returns {string} - Formatted percentage
 */
export const formatPercentage = (val, decimals = 1) => {
    if (val === null || val === undefined) return "0%";
    return `${Number(val).toFixed(decimals)}%`;
};

/**
 * Format trend with direction
 * @param {number|null} value - Percentage change
 * @returns {{ text: string, direction: 'up' | 'down' | 'neutral' | 'na' }}
 */
export const formatTrend = (value) => {
    if (value === null) return { text: 'N/A', direction: 'na' };
    if (value === undefined || value === 0) return { text: '0%', direction: 'neutral' };

    const direction = value > 0 ? 'up' : 'down';
    const text = `${value > 0 ? '+' : ''}${value.toFixed(1)}%`;
    return { text, direction };
};

/* ---------------- TEXT FORMATTING ---------------- */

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
 * Capitalize first letter
 */
export const capitalize = (str) => {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
};

/**
 * Convert string to slug
 */
export const slugify = (str) => {
    if (!str) return '';
    return str
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
};

/**
 * Ensure URL uses HTTPS protocol
 * @param {string} url 
 * @returns {string}
 */
export const ensureHttps = (url) => {
    if (!url) return '';
    if (url.startsWith('https://')) return url;
    if (url.startsWith('http://')) return url.replace(/^http:/, 'https:');
    if (url.startsWith('//')) return 'https:' + url;
    return url;
};

/* ---------------- DATE/DURATION FORMATTING ---------------- */

/**
 * Format duration from seconds to human-readable string
 * @param {number} seconds - Duration in seconds
 * @param {object} options - Formatting options
 * @param {boolean} options.showUnits - Show units (s, m, h) instead of colon format
 * @param {boolean} options.alwaysShowMinutes - Always show minutes even for < 60s
 * @returns {string} Formatted duration
 */
export const formatDuration = (seconds, options = {}) => {
    const { showUnits = false, alwaysShowMinutes = false } = options;

    if (!seconds || seconds < 0) return showUnits ? '0s' : '0:00';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
        if (showUnits) return `${hours}h ${minutes}m ${secs}s`;
        return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    if (minutes > 0 || alwaysShowMinutes) {
        if (showUnits) return minutes > 0 ? `${minutes}m ${secs}s` : `${secs}s`;
        return `${minutes}:${String(secs).padStart(2, '0')}`;
    }

    if (showUnits) return `${secs}s`;
    return `0:${String(secs).padStart(2, '0')}`;
};

/**
 * Format duration for short display (badges)
 * @param {number} seconds
 * @returns {string} e.g. "15s", "1m 30s", "1h 5m"
 */
export const formatDurationShort = (seconds) => {
    if (!seconds || seconds < 0) return '0s';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
    if (minutes > 0) return secs > 0 ? `${minutes}m ${secs}s` : `${minutes}m`;
    return `${secs}s`;
};

/**
 * Format file size from bytes to human-readable string
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted size (e.g., "17.6 MB")
 */
export const formatFileSize = (bytes) => {
    if (!bytes || bytes < 0) return '0 B';

    const units = ['B', 'KB', 'MB', 'GB'];
    let unitIndex = 0;
    let size = bytes;

    while (size >= 1024 && unitIndex < units.length - 1) {
        size /= 1024;
        unitIndex++;
    }

    if (unitIndex >= 2) return `${size.toFixed(1)} ${units[unitIndex]}`;
    return `${Math.round(size)} ${units[unitIndex]}`;
};

/**
 * Format watch time (milliseconds -> HH:MM:SS or MM:SS or Xs)
 * @param {number} ms - Milliseconds
 * @param {boolean} compact - If true, show compact format (e.g., "2h 30m", "45s")
 * @returns {string} - Formatted time
 */
export const formatWatchTime = (ms, compact = false) => {
    if (!ms || ms < 0) return compact ? "0s" : "0:00";

    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (compact) {
        if (hours > 0) return `${hours}h ${minutes}m`;
        if (minutes > 0) return `${minutes}m ${seconds}s`;
        return `${seconds}s`;
    }

    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

/**
 * Simple check if value is not empty
 */
export const isNotEmpty = (value) => {
    return !!value && value.toString().trim().length > 0;
};
