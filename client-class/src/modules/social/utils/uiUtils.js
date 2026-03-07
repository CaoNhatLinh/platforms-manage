import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

const calculatePopupPosition = (triggerPosition, popupSize, options = {}) => {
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

    const requiredHorizontal = width + offset + padding;
    const requiredVertical = height + offset + padding;

    const showOnLeft = preferRight
        ? spaceOnRight < requiredHorizontal && spaceOnLeft >= requiredHorizontal
        : spaceOnLeft >= requiredHorizontal || spaceOnRight < requiredHorizontal;

    const showAbove = preferBelow
        ? spaceBelow < requiredVertical && spaceAbove >= requiredVertical
        : spaceAbove >= requiredVertical || spaceBelow < requiredVertical;

    const left = Math.max(padding, Math.min(
        showOnLeft ? x - width - offset : x + offset,
        viewportWidth - width - padding,
    ));

    const top = Math.max(padding, Math.min(
        showAbove ? y - height - offset : y + offset,
        viewportHeight - height - padding,
    ));

    return { top, left, showOnLeft, showAbove };
};

const isInViewport = (element, threshold = 0) => {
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

const getScrollPosition = (element) => {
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

const cn = (...inputs) => twMerge(clsx(inputs));

export { calculatePopupPosition, cn, getScrollPosition, isInViewport };
