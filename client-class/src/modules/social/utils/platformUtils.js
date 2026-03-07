import { Component, createElement } from 'react';

import { HiQuestionMarkCircle } from 'react-icons/hi2';

import { PLATFORM_CONFIG, getPlatformIdFromProvider } from '../constants/platformConfig';

const DEFAULT_COLOR_CLASSES = {
    bg: 'bg-slate-600',
    text: 'text-slate-600',
    border: 'border-slate-300',
    hover: 'hover:border-slate-300',
    bgLight: 'bg-slate-50',
    textLight: 'text-slate-700',
};

const DEFAULT_PLATFORM_CONFIG = {
    icon: PLATFORM_CONFIG.facebook.icon,
    label: 'Unknown',
    bgColor: 'bg-slate-600',
    textColor: 'text-slate-600',
    bgLight: 'bg-slate-50',
    border: 'border-slate-300',
};

const PLATFORM_COLOR_MAP = {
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

const normalizePlatformType = (platform) => {
    if (!platform) return null;
    const lowered = platform.toLowerCase();
    // Try exact match first, then use provider alias lookup
    if (PLATFORM_CONFIG[lowered]) return lowered;
    const resolved = getPlatformIdFromProvider(lowered);
    return resolved !== 'facebook' || lowered.includes('facebook') ? resolved : null;
};

export const isFacebookProvider = (provider) => (provider || '').toLowerCase().includes('facebook');
export const isInstagramProvider = (provider) => (provider || '').toLowerCase().includes('instagram');
export const isTikTokProvider = (provider) => {
    const p = (provider || '').toLowerCase();
    return p === 'tiktok' || p === 'tiktok_business';
};
export const isGoogleProvider = (provider) => (provider || '').toLowerCase().includes('google');

export const formatProviderLabel = (provider) => {
    if (!provider) return 'Unknown';
    const type = normalizePlatformType(provider);
    if (type && PLATFORM_CONFIG[type]) return PLATFORM_CONFIG[type].name;
    // Fallback: replace underscores and capitalize
    return provider.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
};

export const formatAccountDisplayName = (account) => {
    if (!account?.name) return 'Unknown Account';
    if (isInstagramProvider(account.provider)) {
        return account.name.startsWith('@') ? account.name : `@${account.name}`;
    }
    return account.name;
};

export const getPlatformColorClasses = (provider) => {
    const type = normalizePlatformType(provider);
    return PLATFORM_COLOR_MAP[type] || DEFAULT_COLOR_CLASSES;
};

export const getPlatformConfig = (platform) => {
    const type = normalizePlatformType(platform);
    const config = type ? PLATFORM_CONFIG[type] : null;

    if (!config) return DEFAULT_PLATFORM_CONFIG;

    return {
        icon: config.icon,
        label: config.name,
        bgColor: config.bgClass,
        textColor: config.textClass,
        bgLight: config.compactBgClass,
        border: config.borderClass
    };
};

export const getPlatformColor = (platform) => {
    const config = getPlatformConfig(platform);
    return {
        bg: config.bgLight,
        text: config.textColor,
        border: config.border
    };
};

export const getPlatformLabel = (platform) => {
    const type = normalizePlatformType(platform);
    if (type) return PLATFORM_CONFIG[type].name;

    if (!platform) return 'Unknown';
    return platform.charAt(0).toUpperCase() + platform.slice(1);
};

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
