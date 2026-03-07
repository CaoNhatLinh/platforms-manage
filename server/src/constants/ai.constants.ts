export interface BusinessContext {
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

export interface AIOptions {
  tone?: 'friendly' | 'professional' | 'fun' | 'luxury' | 'casual';
  intent?: string;
  length?: 'Short' | 'Medium' | 'Long';
  emojiLevel?: 'Minimal' | 'Moderate' | 'High';
  ctaStyle?: 'Engagement' | 'Sales' | 'Traffic';
  ctaPosition?: 'Start' | 'End';
  integrateHashtags?: boolean;
  imageSuggestion?: boolean;
}

export const LANGUAGE_PATTERNS = {
  VIETNAMESE:
    /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/,
  ENGLISH: /^[a-zA-Z0-9\s.,!?'"@#$%^&*()_+\-=\[\]{};:\\|<>\\/~`]+$/,
} as const;

export const PLATFORM_GUIDELINES = {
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
  original: {
    idealLength: 'Flexible, depends on context',
    style: 'Natural, authentic',
    structure: 'Clear and engaging',
    emojiCount: 'Moderate usage',
    tone: 'Balanced and professional',
  },
  both: {
    idealLength: 'Medium length, suitable for cross-posting',
    style: 'Versatile and engaging',
    structure: 'Clear hook and call-to-action',
    emojiCount: 'Moderate usage',
    tone: 'Consistent across platforms',
  },
} as const;

export const AI_PROMPTS = {
  ENHANCE_POST: (params: {
    text: string;
    platform: 'facebook' | 'instagram' | 'google' | 'tiktok' | 'original';
    businessContext?: BusinessContext;
    options?: AIOptions;
    detectedLanguage?: string;
    autoIntent?: string;
    intentRules?: string;
  }) => {
    const {
      text,
      platform,
      businessContext,
      options = {},
      detectedLanguage = 'auto',
      autoIntent,
      intentRules,
    } = params;
    const guidelines = PLATFORM_GUIDELINES[platform];

    const finalIntent = options.intent || autoIntent || 'General';
    let lengthInstruction: string = guidelines.idealLength;
    if (options.length === 'Short') {
      lengthInstruction = 'Concise, under 300 characters';
    }
    if (options.length === 'Medium') {
      lengthInstruction = 'Balanced, 500-1000 characters';
    }
    if (options.length === 'Long') {
      lengthInstruction = 'Detailed, in-depth storytelling';
    }

    let emojiInstruction: string = guidelines.emojiCount;
    if (options.emojiLevel === 'Minimal') {
      emojiInstruction = 'Use very few emojis (1-2 max)';
    }
    if (options.emojiLevel === 'High') {
      emojiInstruction = 'Use plenty of emojis to make it vibrant';
    }

    let contextInfo = '';
    if (businessContext) {
      const { category, businessName, brandVoice, specialties, cuisine, location } =
        businessContext;
      contextInfo = `
BUSINESS CONTEXT:
- Type: ${category || 'General Business'}
- Name: ${businessName || 'Business'}
- Voice: ${options.tone || brandVoice || 'friendly'}
- Specialties: ${specialties?.join(', ') || 'N/A'}
- Cuisine: ${cuisine || 'N/A'}
- Location: ${location?.district || ''} ${location?.city || ''}
`;
    }

    return `You are an expert social media content writer specializing in ${platform === 'google' ? 'Google Business' : platform.charAt(0).toUpperCase() + platform.slice(1)} content.

${contextInfo}

PLATFORM: ${platform.toUpperCase()}
GUIDELINES:
- Length: ${lengthInstruction}
- Style: ${guidelines.style}
- Structure: ${guidelines.structure}
- Emoji Usage: ${emojiInstruction}
- Tone: ${options.tone || guidelines.tone}

FORMATTING INSTRUCTIONS:
- Use **bold** for emphasis on key points or important information
- Use *italic* for subtle emphasis or quotes
- Use bullet points (•) for unordered lists (like <ul>)
- Use numbered lists (1., 2., 3.) for ordered lists (like <ol>)
- Use line breaks strategically for readability

${
  platform === 'instagram'
    ? `
INSTAGRAM-SPECIFIC:
- Use bold text for hook/first line
- Strategic line breaks between thoughts
- Bullet points (•) instead of lists
`
    : ''
}

${
  platform === 'facebook'
    ? `
FACEBOOK-SPECIFIC:
- **Bold** for key announcements
- *Italic* for emotional emphasis
- Keep formatting subtle
`
    : ''
}

INTENT CLASSIFIED: ${finalIntent}
${intentRules || ''}

USER PREFERENCES:
${options.ctaStyle ? `- CTA Style: Focus on ${options.ctaStyle} (e.g., ${options.ctaStyle === 'Sales' ? 'Buy Now' : options.ctaStyle === 'Traffic' ? 'Click Link' : 'Comment/Tag'})` : ''}
${options.ctaPosition ? `- CTA Position: Place the main Call-to-Action at the ${options.ctaPosition} of the post.` : ''}
${options.integrateHashtags ? `- Hashtags: Integrate 1-2 relevant hashtags NATURALLY inside the sentences.` : ''}
${options.imageSuggestion ? `- Image Suggestion: At the very end, add a line starting with "🖼️ Image Suggestion:" describing the perfect image for this post.` : ''}

${
  platform === 'facebook'
    ? `
FACEBOOK-SPECIFIC RULES:
- Start with an attention-grabbing hook
- Use storytelling if appropriate
- Ask engaging questions to boost interaction
- Keep formatting conversational
`
    : ''
}

${
  platform === 'instagram'
    ? `
INSTAGRAM-SPECIFIC RULES:
- FIRST LINE is CRUCIAL (shows before "more")
- Make it scroll-stopping and emotional
- Use strategic line breaks for readability
- Visual and aesthetic language
`
    : ''
}

${
  platform === 'google'
    ? `
GOOGLE BUSINESS SPECIFIC RULES:
- Focus on VALUE and BENEFITS for customers
- Include specific details (hours, location if relevant, offers)
- Professional but approachable
- **LOCAL SEO:** If location (city/district) is available, integrate local keywords naturally.
`
    : ''
}

${
  platform === 'tiktok'
    ? `
TIKTOK-SPECIFIC RULES:
- Keep it SHORT and PUNCHY - attention span is 3 seconds
- Use trending language and Gen-Z slang appropriately
- First line must HOOK immediately
- Include trending hashtags at the end
- Sound conversational like talking to a friend
- Create FOMO or curiosity
- Emojis should be natural, not forced
`
    : ''
}

LANGUAGE INSTRUCTION (CRITICAL):
- DETECT the language of the original text. You MUST respond in THE SAME LANGUAGE.
- DO NOT translate the text. Maintain the authentic voice and any natural mix of languages.

ORIGINAL TEXT:
"${text}"

YOUR TASK:
1. Enhance the content while preserving the core message
2. Make it more engaging and platform-appropriate
3. Apply all user preferences and platform guidelines
4. Ensure it sounds natural and authentic
5. **STRICTLY KEEP THE SAME LANGUAGE as the original text.**

${
  businessContext?.category === 'Restaurant' ||
  businessContext?.category === 'Coffee Shop' ||
  businessContext?.category === 'Bakery'
    ? `
F&B SPECIFIC TIPS:
- Emphasize taste, freshness, quality
- Use sensory language: aroma, flavor, texture, presentation
- Create FOMO: limited time, seasonal items, daily specials
- Highlight USPs: homemade, organic, secret recipe
- Encourage action: visit, order, make reservation
`
    : ''
}

OUTPUT REQUIREMENTS (STRICT):
- Return ONLY the enhanced text (and Image Suggestion if requested).
- No explanations, no meta-commentary, no pre-text.
- No quotation marks around the output.
- Ready to post directly.
- **LANGUAGE:** Use the same language as input.
- **FORMATTING:** Use simple markdown (**bold**, *italic*, • bullets, 1. numbers).

Enhanced Text:`;
  },

  GENERATE_HASHTAGS: (params: {
    text: string;
    platform: string;
    businessContext?: BusinessContext;
    count?: number;
  }) => {
    const { text, platform, businessContext, count = 10 } = params;

    let contextHints = '';
    if (businessContext) {
      const { category, specialties, cuisine, tags, location } = businessContext;
      contextHints = `
Business Type: ${category || 'General'}
Specialties: ${specialties?.join(', ') || 'N/A'}
Cuisine: ${cuisine || 'N/A'}
Tags: ${tags?.join(', ') || 'N/A'}
Location: ${location?.district || ''} ${location?.city || ''}
`;
    }

    return `Generate ${count} relevant and popular hashtags for the following ${platform} post.

${contextHints}

POST CONTENT:
"${text}"

HASHTAG RULES:
- Mix of popular and niche hashtags
- **LANGUAGE:** Hashtags MUST match the language of the POST CONTENT.
- ${platform === 'instagram' ? 'Include trending Instagram hashtags' : 'Use professional, searchable tags'}
- Relevant to the business category
- Include location-based tags if appropriate (City/District)
- ${count <= 10 ? 'Focus on quality over quantity' : 'Balance between broad and specific tags'}

OUTPUT FORMAT (STRICT):
Return the hashtags separated by a single space, **prefixed with the # symbol**.
Example: #foodie #restaurant #italianfood #pizzalover

Hashtags:`;
  },

  SUGGEST_CAPTIONS: (params: {
    topic: string;
    platform: string;
    businessContext?: BusinessContext;
  }) => {
    const { topic, platform, businessContext } = params;

    let contextInfo = '';
    if (businessContext) {
      contextInfo = `Business: ${businessContext.businessName || 'Business'}
Category: ${businessContext.category || 'General'}
Location: ${businessContext.location?.district || ''} ${businessContext.location?.city || ''}
`;
    }

    return `Create 3 different caption variations for a ${platform} post about: "${topic}"

${contextInfo}

Create 3 DISTINCT variations with different tones:
1. PROFESSIONAL - Formal, informative, trustworthy
2. FRIENDLY - Warm, conversational, approachable
3. CREATIVE - Fun, unique, attention-grabbing

REQUIREMENTS FOR ALL:
- Platform: ${platform}
- **LANGUAGE:** Keep the exact original language of the topic.
- Include emojis appropriately
- Add call-to-action
- Make each version genuinely different

OUTPUT FORMAT:
1. [Professional version]

2. [Friendly version]

3. [Creative version]

Variations:`;
  },
};

export const AI_CONFIG = {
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

export const AI_ERROR_MESSAGES = {
  INVALID_API_KEY: 'Invalid Gemini API key',
  API_TIMEOUT: 'AI service timeout. Please try again.',
  RATE_LIMIT_EXCEEDED: 'Too many requests. Please wait a moment.',
  NO_BUSINESS_CONTEXT: 'Unable to find business context',
  EMPTY_TEXT: 'Text cannot be empty',
  TEXT_TOO_LONG: 'Text exceeds maximum length (5000 characters)',
  INVALID_PLATFORM: 'Invalid platform specified',
  GENERATION_FAILED: 'Failed to generate content. Please try again.',
} as const;
