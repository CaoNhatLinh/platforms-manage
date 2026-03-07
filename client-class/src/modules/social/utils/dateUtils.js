import { format, formatDistanceToNow, isToday, isYesterday, isTomorrow } from 'date-fns';

import { DATE_FORMATS } from '../constants/dateFormats';
import { MS_PER_MINUTE } from '../constants/time';

const PRESET_DAY_OFFSETS = {
    last_7_days: 6,
    last_14_days: 13,
    last_28_days: 27,
    last_90_days: 89,
};

const DEFAULT_OFFSET = 27;

const PERIOD_OFFSETS = { day: 1, week: 7 };
const DEFAULT_PERIOD_OFFSET = 28;

const toDate = (value) => {
    if (!value) return new Date();
    return value instanceof Date ? value : new Date(value);
};

const setEndOfDay = (date) => {
    date.setHours(23, 59, 59, 999);
    return date;
};

const formatPostDate = (date) => {
    if (!date) return '';
    return format(toDate(date), DATE_FORMATS.SHORT_DATE_NO_YEAR);
};

const formatPostTime = (date) => {
    if (!date) return '';
    return format(toDate(date), DATE_FORMATS.TIME_12H);
};

const formatPostDateTime = (date) => {
    if (!date) return '';
    return format(toDate(date), DATE_FORMATS.SHORT_DATETIME);
};

const formatFullDateTime = (date) => {
    if (!date) return '';
    return format(toDate(date), DATE_FORMATS.NARRATIVE_DATETIME);
};

const formatRelativeTime = (date) => {
    if (!date) return '';
    return formatDistanceToNow(toDate(date), { addSuffix: true });
};

const getSmartDateLabel = (date) => {
    if (!date) return '';
    const dateObj = toDate(date);

    if (isToday(dateObj)) return 'Today';
    if (isYesterday(dateObj)) return 'Yesterday';
    if (isTomorrow(dateObj)) return 'Tomorrow';

    return format(dateObj, DATE_FORMATS.SHORT_DATE);
};

const formatForDatetimeInput = (date) => {
    if (!date) return '';
    const dateObj = toDate(date);
    return new Date(dateObj.getTime() - dateObj.getTimezoneOffset() * MS_PER_MINUTE)
        .toISOString()
        .slice(0, 16);
};

const ensureDate = (date) => toDate(date);

const getDateRange = (period) => {
    const now = new Date();
    const startDate = new Date();

    startDate.setDate(now.getDate() - (PERIOD_OFFSETS[period] || DEFAULT_PERIOD_OFFSET));

    return { startDate: startDate.toISOString(), endDate: now.toISOString() };
};

const getDatePresets = () => [
    { label: 'Today', value: 'today' },
    { label: 'Yesterday', value: 'yesterday' },
    { label: 'Last 7 days', value: 'last_7_days' },
    { label: 'Last 14 days', value: 'last_14_days' },
    { label: 'Last 28 days', value: 'last_28_days' },
    { label: 'Last 90 days', value: 'last_90_days' },
    { label: 'This month', value: 'this_month' },
    { label: 'Last month', value: 'last_month' },
    { label: 'Custom', value: 'custom' },
];

const calculateDateRange = (preset) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let startDate = new Date(today);
    let endDate = setEndOfDay(new Date(today));

    if (preset === 'today') {
        return { startDate, endDate };
    }

    if (preset === 'yesterday') {
        startDate.setDate(startDate.getDate() - 1);
        endDate = setEndOfDay(new Date(startDate));
        return { startDate, endDate };
    }

    if (preset === 'this_month') {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        return { startDate, endDate };
    }

    if (preset === 'last_month') {
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        endDate = setEndOfDay(new Date(now.getFullYear(), now.getMonth(), 0));
        return { startDate, endDate };
    }

    const offset = PRESET_DAY_OFFSETS[preset] ?? DEFAULT_OFFSET;
    startDate.setDate(startDate.getDate() - offset);

    return { startDate, endDate };
};

const formatDate = (date, pattern = DATE_FORMATS.SHORT_DATE) => {
    if (!date) return '';
    return format(ensureDate(date), pattern);
};

const formatDateRange = (start, end) => {
    if (!start || !end) return '';
    const startDate = ensureDate(start);
    const endDate = ensureDate(end);

    if (startDate.getFullYear() !== endDate.getFullYear()) {
        return `${format(startDate, DATE_FORMATS.SHORT_DATE)} - ${format(endDate, DATE_FORMATS.SHORT_DATE)}`;
    }

    return `${format(startDate, DATE_FORMATS.SHORT_DATE_NO_YEAR)} - ${format(endDate, DATE_FORMATS.SHORT_DATE)}`;
};

export {
    calculateDateRange,
    ensureDate,
    formatDate,
    formatDateRange,
    formatForDatetimeInput,
    formatFullDateTime,
    formatPostDate,
    formatPostDateTime,
    formatPostTime,
    formatRelativeTime,
    getDatePresets,
    getDateRange,
    getSmartDateLabel,
};
