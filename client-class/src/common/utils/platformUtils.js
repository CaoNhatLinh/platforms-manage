/**
 * Platform-specific utilities and components (hooks-free version)
 */

/**
 * Get platform color classes
 * @param {string} platform - Platform name
 * @returns {Object} - { bg, text, border }
 */
export const getPlatformColor = (platform) => {
    const normalized = platform?.toLowerCase();
    
    if (normalized?.includes('facebook')) {
        return {
            bg: 'bg-blue-50',
            text: 'text-blue-600',
            border: 'border-blue-200'
        };
    }
    
    if (normalized?.includes('instagram')) {
        return {
            bg: 'bg-pink-50',
            text: 'text-pink-600',
            border: 'border-pink-200'
        };
    }
    
    if (normalized?.includes('google')) {
        return {
            bg: 'bg-red-50',
            text: 'text-red-600',
            border: 'border-red-200'
        };
    }
    
    return {
        bg: 'bg-slate-50',
        text: 'text-slate-600',
        border: 'border-slate-200'
    };
};

/**
 * Get platform label
 * @param {string} platform - Platform name
 * @returns {string} - Formatted platform label
 */
export const getPlatformLabel = (platform) => {
    if (!platform) return 'Unknown';
    
    const normalized = platform.toLowerCase();
    
    if (normalized.includes('facebook')) return 'Facebook';
    if (normalized.includes('instagram')) return 'Instagram';
    if (normalized.includes('google')) return 'Google Business';
    
    return platform.charAt(0).toUpperCase() + platform.slice(1);
};

/**
 * Get platform icon name (for use with Lucide React)
 * @param {string} platform - Platform name
 * @returns {string} - Icon name
 */
export const getPlatformIconName = (platform) => {
    const normalized = platform?.toLowerCase();
    
    if (normalized?.includes('facebook')) return 'Facebook';
    if (normalized?.includes('instagram')) return 'Instagram';
    if (normalized?.includes('google')) return 'MapPin';
    
    return 'HelpCircle';
};

// PlatformIcon react component - renders an icon for a given platform
import React, { createElement } from 'react';
import { Facebook, Instagram, MapPin, HelpCircle } from 'lucide-react';

export const PlatformIcon = ({ platform, size = 16, className = '' }) => {
    const normalized = (platform || '').toLowerCase();
    if (normalized.includes('facebook')) return createElement(Facebook, { size, className });
    if (normalized.includes('instagram')) return createElement(Instagram, { size, className });
    if (normalized.includes('google')) return createElement(MapPin, { size, className });
    return createElement(HelpCircle, { size, className });
};
