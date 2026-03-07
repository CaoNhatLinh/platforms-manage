interface BusinessContext {
  category?: string;
  businessName?: string;
  brandVoice?: 'friendly' | 'professional' | 'fun' | 'luxury' | 'casual';
  targetAudience?: string;
  specialties?: string[];
  menuHighlights?: string[];
  priceRange?: 'budget' | 'mid-range' | 'premium';
  cuisine?: string;
  location?: {
    city?: string;
    district?: string;
  };
  tags?: string[];
}

interface AIOptions {
  tone?:
  | 'friendly'
  | 'professional'
  | 'fun'
  | 'luxury'
  | 'casual'
  | 'Sales'
  | 'Traffic'
  | 'Engagement';
  intent?: string;
  length?: 'Short' | 'Medium' | 'Long';
  emojiLevel?: 'Minimal' | 'Moderate' | 'High';
  ctaStyle?: 'Engagement' | 'Sales' | 'Traffic';
  ctaPosition?: 'Start' | 'End';
  integrateHashtags?: boolean;
  imageSuggestion?: boolean;
  regenerate?: boolean;
}

const PLATFORM_GUIDELINES = {
  facebook: {
    idealLength: '500-1000 characters',
    style: 'Conversational, community-focused',
    structure: '2-3 short paragraphs with moderate emojis',
    emojiCount: '2-4 emojis per post',
    tone: 'Storytelling, engaging questions, clear call-to-action',
  },
  instagram: {
    idealLength: '125-150 words (max 2200 chars)',
    style: 'Visual-first, emotive, aesthetic',
    structure: 'Hook line → Body → CTA → Strategic line breaks',
    emojiCount: '5-10 emojis',
    tone: 'Authentic, personal, trending',
  },
  google: {
    idealLength: 'Max 1500 characters',
    style: 'Informative, helpful, local-focused',
    structure: 'Value proposition → Details → Clear CTA',
    emojiCount: '0-2 emojis',
    tone: 'Professional, approachable, value-driven',
  },
  tiktok: {
    idealLength: '150-300 characters (max 2200)',
    style: 'Trendy, casual, Gen-Z friendly',
    structure: 'Hook → Quick value → Hashtags',
    emojiCount: '2-5 emojis',
    tone: 'Fun, authentic, viral-worthy, relatable',
  },
} as const;

const AI_CONFIG = {
  MAX_RETRIES: 3,
  TIMEOUT: 30000,
  TEMPERATURE: 0.7,
  MAX_OUTPUT_TOKENS: 2048,
  MODEL_NAME: 'gemini-2.5-flash-lite',
  RATE_LIMIT: {
    MAX_REQUESTS_PER_MINUTE: 10,
    MAX_REQUESTS_PER_HOUR: 100,
  },
  CACHE: {
    ENABLED: true,
    TTL: 3600,
  },
} as const;

export { AI_CONFIG, AIOptions, BusinessContext, PLATFORM_GUIDELINES };
