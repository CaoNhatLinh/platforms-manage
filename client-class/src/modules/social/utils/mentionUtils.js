export const MENTION_MARKUP_REGEX = /@\[([^\]]+)\]\(([^)]+)\)/g;

export const formatMentionMarkup = (userName, userId) =>
    `@[${userName}](${userId})`;

export const parseMentions = (text) => {
    if (!text) return [];

    const segments = [];
    let lastIndex = 0;
    let match;

    MENTION_MARKUP_REGEX.lastIndex = 0;

    while ((match = MENTION_MARKUP_REGEX.exec(text)) !== null) {
        if (match.index > lastIndex) {
            segments.push({
                type: 'text',
                text: text.substring(lastIndex, match.index)
            });
        }

        segments.push({
            type: 'mention',
            text: match[0],
            userName: match[1],
            userId: match[2]
        });

        lastIndex = MENTION_MARKUP_REGEX.lastIndex;
    }

    if (lastIndex < text.length) {
        segments.push({
            type: 'text',
            text: text.substring(lastIndex)
        });
    }

    return segments;
};

export const markupToReadable = (text) => {
    if (!text) return '';
    return text.replace(MENTION_MARKUP_REGEX, '@$1');
};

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
