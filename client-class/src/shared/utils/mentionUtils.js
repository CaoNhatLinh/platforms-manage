/**
 * mentionUtils.js
 * 
 * Centralized utility for handling @mentions logic using a markup format: @[Name](userId)
 * This ensures accurate mapping and premium rendering across the app.
 */

/**
 * Regex pattern to match mentions in format: @[User Name](userId)
 * Groups: 1: User Name, 2: User ID
 */
export const MENTION_MARKUP_REGEX = /@\[([^\]]+)\]\(([^)]+)\)/g;

/**
 * Formats a user selection into a markup string.
 * @param {string} userName 
 * @param {string} userId 
 * @returns {string}
 */
export const formatMentionMarkup = (userName, userId) => {
    return `@[${userName}](${userId})`;
};

/**
 * Parses text containing markups and returns it as a list of segments.
 * Useful for custom rendering in React.
 * @param {string} text 
 * @returns {Array<{text: string, type: 'text'|'mention', userName?: string, userId?: string}>}
 */
export const parseMentions = (text) => {
    if (!text) return [];

    const segments = [];
    let lastIndex = 0;
    let match;

    // Reset regex index
    MENTION_MARKUP_REGEX.lastIndex = 0;

    while ((match = MENTION_MARKUP_REGEX.exec(text)) !== null) {
        // Add preceding text segment
        if (match.index > lastIndex) {
            segments.push({
                type: 'text',
                text: text.substring(lastIndex, match.index)
            });
        }

        // Add mention segment
        segments.push({
            type: 'mention',
            text: match[0],
            userName: match[1],
            userId: match[2]
        });

        lastIndex = MENTION_MARKUP_REGEX.lastIndex;
    }

    // Add remaining text
    if (lastIndex < text.length) {
        segments.push({
            type: 'text',
            text: text.substring(lastIndex)
        });
    }

    return segments;
};

/**
 * Converts markup text back to readable text (e.g. for simple alerts or log messages)
 * @param {string} text 
 * @returns {string}
 */
export const markupToReadable = (text) => {
    if (!text) return '';
    return text.replace(MENTION_MARKUP_REGEX, '@$1');
};

/**
 * Extracts all user IDs from markup text.
 * @param {string} text 
 * @returns {string[]}
 */
export const extractMentionedIds = (text) => {
    if (!text) return [];
    const ids = [];
    let match;
    MENTION_MARKUP_REGEX.lastIndex = 0;
    while ((match = MENTION_MARKUP_REGEX.exec(text)) !== null) {
        ids.push(match[2]);
    }
    return [...new Set(ids)];
};
