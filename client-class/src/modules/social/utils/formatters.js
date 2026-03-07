import { MS_PER_SECOND, SECONDS_PER_HOUR, SECONDS_PER_MINUTE } from '../constants/time';

const MILLION = 1000000;
const THOUSAND = 1000;
const BYTES_PER_UNIT = 1024;
const DEFAULT_TRUNCATE_LENGTH = 100;
const FILE_SIZE_UNITS = ['B', 'KB', 'MB', 'GB'];
const FILE_SIZE_DECIMAL_THRESHOLD = 2;

const decomposeDuration = (totalSeconds) => ({
    hours: Math.floor(totalSeconds / SECONDS_PER_HOUR),
    minutes: Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE),
    seconds: Math.floor(totalSeconds % SECONDS_PER_MINUTE),
});

const formatNumber = (num) => {
    if (num === null || num === undefined) return '0';
    if (num >= MILLION) return (num / MILLION).toFixed(1).replace(/\.0$/, '') + 'M';
    if (num >= THOUSAND) return (num / THOUSAND).toFixed(1).replace(/\.0$/, '') + 'K';
    return num.toLocaleString();
};

const formatCompactNumber = formatNumber;
const formatEngagement = formatNumber;

const formatPercentage = (val, decimals = 1) => {
    if (val === null || val === undefined) return '0%';
    return `${Number(val).toFixed(decimals)}%`;
};

const formatTrend = (value) => {
    if (value === null) return { text: 'N/A', direction: 'na' };
    if (value === undefined || value === 0) return { text: '0%', direction: 'neutral' };

    const direction = value > 0 ? 'up' : 'down';
    const text = `${value > 0 ? '+' : ''}${value.toFixed(1)}%`;
    return { text, direction };
};

const truncateText = (text, maxLength = DEFAULT_TRUNCATE_LENGTH) => {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
};

const capitalize = (str) => {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
};

const slugify = (str) => {
    if (!str) return '';
    return str
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
};

const ensureHttps = (url) => {
    if (!url) return '';
    if (url.startsWith('https://')) return url;
    if (url.startsWith('http://')) return url.replace(/^http:/, 'https:');
    if (url.startsWith('//')) return 'https:' + url;
    return url;
};

const formatDuration = (seconds, options = {}) => {
    const { showUnits = false, alwaysShowMinutes = false } = options;

    if (!seconds || seconds < 0) return showUnits ? '0s' : '0:00';

    const { hours, minutes, seconds: secs } = decomposeDuration(seconds);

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

const formatDurationShort = (seconds) => {
    if (!seconds || seconds < 0) return '0s';

    const { hours, minutes, seconds: secs } = decomposeDuration(seconds);

    if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
    if (minutes > 0) return secs > 0 ? `${minutes}m ${secs}s` : `${minutes}m`;
    return `${secs}s`;
};

const formatFileSize = (bytes) => {
    if (!bytes || bytes < 0) return '0 B';

    let unitIndex = 0;
    let size = bytes;

    while (size >= BYTES_PER_UNIT && unitIndex < FILE_SIZE_UNITS.length - 1) {
        size /= BYTES_PER_UNIT;
        unitIndex++;
    }

    if (unitIndex >= FILE_SIZE_DECIMAL_THRESHOLD) return `${size.toFixed(1)} ${FILE_SIZE_UNITS[unitIndex]}`;
    return `${Math.round(size)} ${FILE_SIZE_UNITS[unitIndex]}`;
};

const formatWatchTime = (ms, compact = false) => {
    if (!ms || ms < 0) return compact ? '0s' : '0:00';

    const { hours, minutes, seconds } = decomposeDuration(Math.floor(ms / MS_PER_SECOND));

    if (compact) {
        if (hours > 0) return `${hours}h ${minutes}m`;
        if (minutes > 0) return `${minutes}m ${seconds}s`;
        return `${seconds}s`;
    }

    if (hours > 0) {
        return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
};

const isNotEmpty = (value) => !!value && value.toString().trim().length > 0;

export {
    capitalize,
    ensureHttps,
    formatCompactNumber,
    formatDuration,
    formatDurationShort,
    formatEngagement,
    formatFileSize,
    formatNumber,
    formatPercentage,
    formatTrend,
    formatWatchTime,
    isNotEmpty,
    slugify,
    truncateText,
};
