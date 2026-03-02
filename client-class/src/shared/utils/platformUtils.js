/**
 * Platform-specific utilities and components (hooks-free version)
 */

import React, { Component, createElement } from 'react';
import { HiQuestionMarkCircle } from 'react-icons/hi2';

/**
 * Get platform configuration (colors, labels, icons)
 * @param {string} platform - Platform name/provider
 * @returns {Object} - { icon, label, bgColor, textColor, bgLight, border }
 */
import { PLATFORM_CONFIG } from '@/shared/constants/platformConfig';

// Helper to normalize platform string
const normalizePlatformType = (platform) => {
    const normalized = (platform || '').toLowerCase();
    if (normalized.includes('facebook')) return 'facebook';
    if (normalized.includes('instagram')) return 'instagram';
    if (normalized.includes('google')) return 'google';
    if (normalized.includes('tiktok')) return 'tiktok';
    return null;
};

/**
 * Check if a provider string belongs to a specific platform.
 * e.g., isPlatformProvider('facebook_page', 'facebook') → true
 */
export const isFacebookProvider = (provider) => (provider || '').toLowerCase().includes('facebook');
export const isInstagramProvider = (provider) => (provider || '').toLowerCase().includes('instagram');
export const isTikTokProvider = (provider) => {
    const p = (provider || '').toLowerCase();
    return p === 'tiktok' || p === 'tiktok_business';
};
export const isGoogleProvider = (provider) => (provider || '').toLowerCase().includes('google');

/**
 * Format provider string as a human-readable label.
 * e.g., 'facebook_page' → 'Facebook Page', 'instagram_business' → 'Instagram'
 * Uses PLATFORM_CONFIG when available, falls back to title case.
 */
export const formatProviderLabel = (provider) => {
    if (!provider) return 'Unknown';
    const type = normalizePlatformType(provider);
    if (type && PLATFORM_CONFIG[type]) return PLATFORM_CONFIG[type].name;
    // Fallback: replace underscores and capitalize
    return provider.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
};

/**
 * Format account display name with proper prefix.
 * Adds @ for Instagram accounts, plain name for others.
 */
export const formatAccountDisplayName = (account) => {
    if (!account?.name) return 'Unknown Account';
    if (isInstagramProvider(account.provider)) {
        return account.name.startsWith('@') ? account.name : `@${account.name}`;
    }
    return account.name;
};

/**
 * Get Tailwind CSS color classes for a platform.
 * Returns bg, text, border, hover, bgLight classes for both accent and interactive states.
 */
export const getPlatformColorClasses = (provider) => {
    const type = normalizePlatformType(provider);
    const colorMap = {
        facebook: {
            bg: 'bg-blue-600', text: 'text-blue-600', border: 'border-blue-300',
            hover: 'hover:border-blue-300', bgLight: 'bg-blue-50', textLight: 'text-blue-700',
        },
        instagram: {
            bg: 'bg-pink-600', text: 'text-pink-600', border: 'border-pink-300',
            hover: 'hover:border-pink-300', bgLight: 'bg-pink-50', textLight: 'text-pink-700',
        },
        tiktok: {
            bg: 'bg-black', text: 'text-black', border: 'border-slate-400',
            hover: 'hover:border-slate-400', bgLight: 'bg-slate-50', textLight: 'text-slate-700',
        },
        google: {
            bg: 'bg-red-600', text: 'text-red-600', border: 'border-red-300',
            hover: 'hover:border-red-300', bgLight: 'bg-red-50', textLight: 'text-red-700',
        },
    };
    return colorMap[type] || {
        bg: 'bg-slate-600', text: 'text-slate-600', border: 'border-slate-300',
        hover: 'hover:border-slate-300', bgLight: 'bg-slate-50', textLight: 'text-slate-700',
    };
};

/**
 * Get platform configuration (colors, labels, icons)
 * @param {string} platform - Platform name/provider
 * @returns {Object} - { icon, label, bgColor, textColor, bgLight, border }
 */
export const getPlatformConfig = (platform) => {
    const type = normalizePlatformType(platform);
    const config = type ? PLATFORM_CONFIG[type] : null;

    if (config) {
        return {
            icon: config.icon,
            label: config.name,
            bgColor: config.bgClass,
            textColor: config.textClass,
            bgLight: config.compactBgClass,
            border: config.borderClass
        };
    }

    return {
        icon: PLATFORM_CONFIG.facebook.icon, // Default icon
        label: 'Unknown',
        bgColor: 'bg-slate-600',
        textColor: 'text-slate-600',
        bgLight: 'bg-slate-50',
        border: 'border-slate-300'
    };
};

/**
 * Get platform color classes (Legacy support)
 * @param {string} platform - Platform name
 * @returns {Object} - { bg, text, border }
 */
export const getPlatformColor = (platform) => {
    const config = getPlatformConfig(platform);
    return {
        bg: config.bgLight,
        text: config.textColor,
        border: config.border
    };
};

/**
 * Get platform label
 * @param {string} platform - Platform name
 * @returns {string} - Formatted platform label
 */
export const getPlatformLabel = (platform) => {
    const type = normalizePlatformType(platform);
    if (type) return PLATFORM_CONFIG[type].name;

    if (!platform) return 'Unknown';
    return platform.charAt(0).toUpperCase() + platform.slice(1);
};



// PlatformIcon class component
class PlatformIcon extends Component {
    render() {
        const { platform, size = 16, className = '' } = this.props;
        const type = normalizePlatformType(platform);

        if (type && PLATFORM_CONFIG[type]) {
            return createElement(PLATFORM_CONFIG[type].icon, { size, className });
        }

        return createElement(HiQuestionMarkCircle, { size, className });
    }
}

export { PlatformIcon };
