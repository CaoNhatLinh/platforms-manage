import { string_to_unicode_variant as toUnicodeVariantImported } from 'string-to-unicode-variant';

import { logError } from './logger';

const FONT_WEIGHT_BOLD_THRESHOLD = 700;
const EXCESSIVE_NEWLINES_PATTERN = /\n{3,}/g;
const UNIQUE_ID_SUBSTRING_START = 2;
const UNIQUE_ID_SUBSTRING_LENGTH = 9;

let toUnicodeVariant = (text) => text;
try {
    if (typeof toUnicodeVariantImported === 'function') {
        toUnicodeVariant = toUnicodeVariantImported;
    }
} catch (e) {
    logError('Error initializing toUnicodeVariant', e);
}

const applyStrikethrough = (text) =>
    text.split('').map((char) => char + '\u0336').join('');

const applyUnderline = (text) =>
    text.split('').map((char) => char + '\u0332').join('');

const applyUnicodeVariant = (text, options) => {
    const fontVariants = [];
    if (options.bold) fontVariants.push('bold');
    if (options.italic) fontVariants.push('italic');
    if (fontVariants.length === 0) return text;

    const converted = toUnicodeVariant(text, fontVariants.join(' '));
    return (converted && converted !== text) ? converted : text;
};

const processTextNode = (node, options) => {
    let text = applyUnicodeVariant(node.textContent, options);
    if (options.strike) text = applyStrikethrough(text);
    if (options.underline) text = applyUnderline(text);
    return text;
};

const resolveStyleOptions = (node, options) => {
    const newOptions = { ...options };
    const tagName = node.tagName.toLowerCase();

    if (tagName === 'b' || tagName === 'strong' || /^h[1-6]$/.test(tagName)) newOptions.bold = true;
    if (tagName === 'i' || tagName === 'em') newOptions.italic = true;
    if (tagName === 'u') newOptions.underline = true;
    if (tagName === 's' || tagName === 'strike' || tagName === 'del') newOptions.strike = true;

    if (node.style) {
        if (node.style.fontWeight === 'bold' || parseInt(node.style.fontWeight) >= FONT_WEIGHT_BOLD_THRESHOLD) {
            newOptions.bold = true;
        }
        if (node.style.fontStyle === 'italic') newOptions.italic = true;
        if (node.style.textDecoration?.includes('underline')) newOptions.underline = true;
        if (node.style.textDecoration?.includes('line-through')) newOptions.strike = true;
    }

    return newOptions;
};

const processListNode = (node, newOptions, processNode) => {
    const tagName = node.tagName.toLowerCase();
    let content = '';

    Array.from(node.children).forEach((child, index) => {
        if (child.tagName.toLowerCase() === 'li') {
            const prefix = tagName === 'ol' ? `${index + 1}. ` : '• ';
            content += prefix + processNode(child, newOptions) + '\n';
        } else {
            content += processNode(child, newOptions);
        }
    });

    return content + '\n';
};

const getTagSuffix = (tagName) => {
    if (tagName === 'p' || /^h[1-6]$/.test(tagName)) return '\n\n';
    if (tagName === 'div') return '\n';
    return '';
};

const convertToSocialText = (html) => {
    if (!html) return '';

    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    const processNode = (node, options = {}) => {
        if (node.nodeType === Node.TEXT_NODE) return processTextNode(node, options);
        if (node.nodeType !== Node.ELEMENT_NODE) return '';

        const tagName = node.tagName.toLowerCase();
        if (tagName === 'br') return '\n';

        const newOptions = resolveStyleOptions(node, options);

        if (tagName === 'ul' || tagName === 'ol') {
            return processListNode(node, newOptions, processNode);
        }

        let content = '';
        Array.from(node.childNodes).forEach((child) => {
            content += processNode(child, newOptions);
        });

        return content + getTagSuffix(tagName);
    };

    const result = processNode(doc.body);
    return result.replace(EXCESSIVE_NEWLINES_PATTERN, '\n\n').trim();
};

const stripHTML = (html) => {
    if (!html) return '';
    const tmp = document.createElement('DIV');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
};

const convertToPlatformFormat = (html) => convertToSocialText(html);

const generateUniqueId = (prefix = 'id') =>
    `${prefix}_${Math.random().toString(36).substr(UNIQUE_ID_SUBSTRING_START, UNIQUE_ID_SUBSTRING_LENGTH)}_${Date.now().toString(36)}`;

const cleanHashtag = (tag) => {
    if (!tag) return '';
    return tag.trim().replace(/^#/, '');
};

const extractHashtags = (text) => {
    if (!text) return [];
    const matches = text.match(/#[\w\u0080-\uffff]+/g);
    return matches ? matches.map((tag) => tag.substring(1)) : [];
};

export {
    cleanHashtag,
    convertToPlatformFormat,
    convertToSocialText,
    extractHashtags,
    generateUniqueId,
    stripHTML,
};
