
import { format, formatDistanceToNow, isToday, isYesterday, isTomorrow } from 'date-fns';
export const formatPostDate = (date) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);
    return format(dateObj, 'MMM d');
};
export const formatPostTime = (date) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);
    return format(dateObj, 'h:mm a');
};
export const formatPostDateTime = (date) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);
    return format(dateObj, 'MMM d, h:mm a');
};
export const formatFullDateTime = (date) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);
    return format(dateObj, "MMMM d, yyyy 'at' h:mm a");
};
export const formatRelativeTime = (date) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);
    return formatDistanceToNow(dateObj, { addSuffix: true });
};
export const getSmartDateLabel = (date) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);
    if (isToday(dateObj)) return 'Today';
    if (isYesterday(dateObj)) return 'Yesterday';
    if (isTomorrow(dateObj)) return 'Tomorrow';
    return format(dateObj, 'MMM d, yyyy');
};
export const formatForDatetimeInput = (date) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);
    return new Date(dateObj.getTime() - (dateObj.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
};
export const ensureDate = (date) => {
    if (!date) return new Date();
    return date instanceof Date ? date : new Date(date);
};
