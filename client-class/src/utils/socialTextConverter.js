
import * as toUnicodeVariantPkg from 'string-to-unicode-variant';
let toUnicodeVariant = (text) => text; 
try {
    if (typeof toUnicodeVariantPkg.default === 'function') {
        toUnicodeVariant = toUnicodeVariantPkg.default;
    } else if (typeof toUnicodeVariantPkg === 'function') {
        toUnicodeVariant = toUnicodeVariantPkg;
    } else {
        const found = Object.values(toUnicodeVariantPkg).find(v => typeof v === 'function');
        if (found) {
            toUnicodeVariant = found;
        } else {
            console.error('Failed to load toUnicodeVariant function. Using fallback.');
        }
    }
} catch (e) {
    console.error('Error initializing toUnicodeVariant:', e);
}
export const convertToSocialText = (html) => {
    if (!html) return '';
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const processNode = (node, options = {}) => {
        if (node.nodeType === Node.TEXT_NODE) {
            let text = node.textContent;
            const fontVariants = [];
            if (options.bold) fontVariants.push('bold');
            if (options.italic) fontVariants.push('italic');
            if (fontVariants.length > 0) {
                const converted = toUnicodeVariant(text, fontVariants.join(' '));
                if (converted && converted !== text) {
                    text = converted;
                }
            }
            if (options.strike) {
                text = text.split('').map(char => char + '\u0336').join('');
            }
            if (options.underline) {
                text = text.split('').map(char => char + '\u0332').join('');
            }
            return text;
        }
        if (node.nodeType !== Node.ELEMENT_NODE) return '';
        let content = '';
        const newOptions = { ...options };
        const tagName = node.tagName.toLowerCase();
        if (tagName === 'b' || tagName === 'strong' || /^h[1-6]$/.test(tagName)) newOptions.bold = true;
        if (tagName === 'i' || tagName === 'em') newOptions.italic = true;
        if (tagName === 'u') newOptions.underline = true;
        if (tagName === 's' || tagName === 'strike' || tagName === 'del') newOptions.strike = true;
        if (node.style) {
            if (node.style.fontWeight === 'bold' || parseInt(node.style.fontWeight) >= 700) newOptions.bold = true;
            if (node.style.fontStyle === 'italic') newOptions.italic = true;
            if (node.style.textDecoration) {
                if (node.style.textDecoration.includes('underline')) newOptions.underline = true;
                if (node.style.textDecoration.includes('line-through')) newOptions.strike = true;
            }
        }
        if (tagName === 'br') {
            return '\n';
        }
        if (tagName === 'ul' || tagName === 'ol') {
            Array.from(node.children).forEach((child, index) => {
                if (child.tagName.toLowerCase() === 'li') {
                    const prefix = tagName === 'ol' ? `${index + 1}. ` : '• ';
                    content += prefix + processNode(child, newOptions) + '\n';
                } else {
                    content += processNode(child, newOptions);
                }
            });
            return content + '\n'; 
        }
        Array.from(node.childNodes).forEach(child => {
            content += processNode(child, newOptions);
        });
        if (tagName === 'p') return content + '\n\n';
        if (/^h[1-6]$/.test(tagName)) return content + '\n\n';
        if (tagName === 'div') return content + '\n';
        return content;
    };
    let result = processNode(doc.body);
    return result.replace(/\n{3,}/g, '\n\n').trim();
};
export const stripHTML = (html) => {
    if (!html) return '';
    const tmp = document.createElement("DIV");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
};
export const htmlToFacebook = (html) => convertToSocialText(html);
export const htmlToInstagram = (html) => convertToSocialText(html);
export const htmlToGoogle = (html) => convertToSocialText(html);
export const convertToPlatformFormat = (html, platform) => {
    return convertToSocialText(html);
};
