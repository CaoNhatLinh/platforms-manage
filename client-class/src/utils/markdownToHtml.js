
export const markdownToHtml = (markdown) => {
    if (!markdown) return '';
    let html = markdown;
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    html = html.replace(/^• (.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*?<\/li>\n?)+/g, '<ul>$&</ul>');
    const parts = html.split(/\n\n+/);
    html = parts.map(part => {
        if (part.startsWith('<ul>')) return part;
        return `<p>${part.replace(/\n/g, '<br>')}</p>`;
    }).join('');
    return html;
};
