/**
 * AI Enhancement Configuration
 * 
 * Centralized config for AI enhancement options.
 * Edit this file to add/remove/modify tone, length, emoji, and CTA options.
 */

export const AI_TONE_OPTIONS = [
    {
        group: 'Basic',
        options: [
            { value: 'friendly', label: 'Friendly' },
            { value: 'professional', label: 'Professional' },
            { value: 'casual', label: 'Casual' },
            { value: 'fun', label: 'Fun' },
        ]
    },
    {
        group: 'Business',
        options: [
            { value: 'luxury', label: 'Luxury' },
            { value: 'Sales', label: 'Sales-Oriented' },
            { value: 'Traffic', label: 'Traffic-Driving' },
            { value: 'Engagement', label: 'Engagement-Focused' },
        ]
    },
    {
        group: 'Creative',
        options: [
            { value: 'inspirational', label: 'Inspirational' },
            { value: 'humorous', label: 'Humorous' },
            { value: 'urgent', label: 'Urgent/FOMO' },
            { value: 'storytelling', label: 'Storytelling' },
        ]
    }
];

/** Flat tone options for simple dropdowns (Settings page) */
export const AI_TONE_OPTIONS_FLAT = AI_TONE_OPTIONS.flatMap(group => group.options);

export const AI_LENGTH_OPTIONS = [
    { value: 'Short', label: 'Short' },
    { value: 'Medium', label: 'Medium' },
    { value: 'Long', label: 'Long' },
];

export const AI_EMOJI_OPTIONS = [
    { value: 'Minimal', label: 'Minimal (1-2)' },
    { value: 'Moderate', label: 'Moderate' },
    { value: 'High', label: 'High (Vibrant)' },
];

export const AI_CTA_OPTIONS = [
    { value: 'Engagement', label: 'Engagement (Tag/Comment)' },
    { value: 'Sales', label: 'Sales (Buy Now)' },
    { value: 'Traffic', label: 'Traffic (Click Link)' },
];

export const AI_DEFAULT_OPTIONS = {
    tone: 'friendly',
    length: 'Medium',
    emojiLevel: 'Moderate',
    ctaStyle: 'Engagement',
    integrateHashtags: false,
    imageSuggestion: false,
};
