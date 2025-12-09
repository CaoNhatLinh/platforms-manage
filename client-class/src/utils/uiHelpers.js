
export const calculatePopupPosition = (
    triggerPosition,
    popupSize,
    options = {}
) => {
    const {
        offset = 15,
        padding = 10,
        preferRight = true,
        preferBelow = true,
    } = options;
    const { x, y } = triggerPosition;
    const { width, height } = popupSize;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const spaceOnRight = viewportWidth - x;
    const spaceOnLeft = x;
    const spaceBelow = viewportHeight - y;
    const spaceAbove = y;
    const needsRight = width + offset + padding;
    const needsLeft = width + offset + padding;
    let showOnLeft = false;
    if (preferRight) {
        showOnLeft = spaceOnRight < needsRight && spaceOnLeft >= needsLeft;
    } else {
        showOnLeft = spaceOnLeft >= needsLeft || spaceOnRight < needsRight;
    }
    const needsBelow = height + offset + padding;
    const needsAbove = height + offset + padding;
    let showAbove = false;
    if (preferBelow) {
        showAbove = spaceBelow < needsBelow && spaceAbove >= needsAbove;
    } else {
        showAbove = spaceAbove >= needsAbove || spaceBelow < needsBelow;
    }
    let left = showOnLeft ? x - width - offset : x + offset;
    let top = showAbove ? y - height - offset : y + offset;
    left = Math.max(padding, Math.min(left, viewportWidth - width - padding));
    top = Math.max(padding, Math.min(top, viewportHeight - height - padding));
    return { top, left, showOnLeft, showAbove };
};
export const isInViewport = (element, threshold = 0) => {
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;
    const visibleHeight = Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0);
    const visibleWidth = Math.min(rect.right, viewportWidth) - Math.max(rect.left, 0);
    const visibleArea = visibleHeight * visibleWidth;
    const totalArea = rect.height * rect.width;
    return visibleArea / totalArea >= threshold;
};
export const getScrollPosition = (element) => {
    if (!element) {
        return {
            scrollTop: window.scrollY || document.documentElement.scrollTop,
            scrollLeft: window.scrollX || document.documentElement.scrollLeft,
        };
    }
    return {
        scrollTop: element.scrollTop,
        scrollLeft: element.scrollLeft,
    };
};
