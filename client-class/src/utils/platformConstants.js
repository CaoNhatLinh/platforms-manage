
export const PLATFORMS = {
    FACEBOOK: 'facebook',
    INSTAGRAM: 'instagram',
    GOOGLE: 'google',
};
export const PROVIDERS = {
    FACEBOOK_PAGE: 'facebook_page',
    INSTAGRAM_BUSINESS: 'instagram_business',
    GOOGLE_BUSINESS: 'google_business',
};
export const PLATFORM_COLORS = {
    facebook: { text: 'text-blue-600', bg: 'bg-blue-100', border: 'border-blue-200' },
    facebook_page: { text: 'text-blue-600', bg: 'bg-blue-100', border: 'border-blue-200' },
    instagram: { text: 'text-pink-600', bg: 'bg-pink-100', border: 'border-pink-200' },
    instagram_business: { text: 'text-pink-600', bg: 'bg-pink-100', border: 'border-pink-200' },
    google: { text: 'text-green-600', bg: 'bg-green-100', border: 'border-green-200' },
    google_business: { text: 'text-green-600', bg: 'bg-green-100', border: 'border-green-200' },
};
export const getPlatformColor = (platform) => {
    const normalized = platform?.toLowerCase().replace('_page', '').replace('_business', '');
    return PLATFORM_COLORS[normalized] || PLATFORM_COLORS[platform] || {
        text: 'text-slate-600',
        bg: 'bg-slate-100',
        border: 'border-slate-200'
    };
};
export const getPlatformLabel = (platform) => {
    const labels = {
        facebook: 'Facebook',
        facebook_page: 'Facebook Page',
        instagram: 'Instagram',
        instagram_business: 'Instagram Business',
        google: 'Google Business',
        google_business: 'Google Business',
    };
    return labels[platform?.toLowerCase()] || platform || 'Unknown';
};
