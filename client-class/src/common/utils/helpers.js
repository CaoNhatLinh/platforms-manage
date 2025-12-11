/**
 * General Helper Utilities
 * Miscellaneous helper functions used across the application
 */

import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge Tailwind CSS classes
 * @param {...any} inputs - Class inputs
 * @returns {string} - Merged class string
 */
export function cn(...inputs) {
    return twMerge(clsx(inputs));
}

/**
 * Get user display name
 * @param {Object} user - User object
 * @returns {string} - Display name or 'Guest'
 */
export const getUserDisplayName = (user) => {
    if (!user) return 'Guest';
    if (user.displayName) return user.displayName;
    return 'Guest';
};

/**
 * Get user email
 * @param {Object} user - User object
 * @returns {string} - Email or 'N/A'
 */
export const getUserEmail = (user) => {
    if (!user) return 'N/A';
    if (user.email) return user.email;
    return 'N/A';
};

/**
 * Log error in development mode
 * @param {string} context - Error context
 * @param {Error} error - Error object
 */
export const logError = (context, error) => {
    if (import.meta.env.DEV) {
        console.error(`[${context}]:`, error);
    }
};

/**
 * Log info in development mode
 * @param {string} context - Info context
 * @param {any} data - Data to log
 */
export const logInfo = (context, data) => {
    if (import.meta.env.DEV) {
        console.log(`[${context}]:`, data);
    }
};

/**
 * Debounce function
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} - Debounced function
 */
export const debounce = (func, wait = 300) => {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
};

/**
 * Throttle function
 * @param {Function} func - Function to throttle
 * @param {number} limit - Time limit in milliseconds
 * @returns {Function} - Throttled function
 */
export const throttle = (func, limit = 300) => {
    let inThrottle;
    return function(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
};
