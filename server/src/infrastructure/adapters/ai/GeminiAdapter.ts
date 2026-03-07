/**
 * GeminiAdapter
 *
 * Infrastructure Layer - Adapter for Google Gemini AI API
 * V2 với platform-specific prompts từ V1
 */

import { config } from '@config/app.config';
import { BusinessContext, AIOptions, PLATFORM_GUIDELINES } from '@domain/constants/ai.constants';
import { ILogger } from '@domain/ports/ILogger';
import { HourlyEngagementStats } from '@domain/ports/IPostRepository';
import { DomainError, ErrorCode, ErrorSeverity } from '@domain/errors/DomainError';
import { GoogleGenerativeAI, GenerativeModel, GenerationConfig } from '@google/generative-ai';

import { PlatformCapabilitiesFactory } from '../platforms/PlatformCapabilities';

/**
 * Engagement data summary for AI analysis
 */
export interface EngagementDataForAI {
  totalPosts: number;
  hourlyStats: HourlyEngagementStats[];
  topPerformingHours: { hour: number; dayOfWeek: number; avgEngagement: number }[];
  platform: string;
}

/**
 * Recommended time slot from AI
 */
export interface RecommendedTimeSlot {
  time: string; // ISO string
  label: string; // Human readable label
  description: string;
  score: number; // 0-100 confidence score
  source: 'user_data' | 'ai_analysis' | 'platform_best_practice';
  reasoning?: string; // AI explanation
}

export interface IGeminiAdapter {
  enhanceText(
    text: string,
    platform: string,
    businessContext?: BusinessContext,
    options?: AIOptions,
    intentRules?: string
  ): Promise<string>;
  generateHashtags(
    content: string,
    platform: string,
    count: number,
    businessContext?: BusinessContext
  ): Promise<string[]>;
  suggestCaptions(
    topic: string,
    platform: string,
    businessContext?: BusinessContext
  ): Promise<string[]>;
  generateImage(
    text: string,
    style?: 'realistic' | 'illustration' | 'artistic' | 'minimal',
    aspectRatio?: '1:1' | '16:9' | '9:16',
    count?: number
  ): Promise<{ prompt: string; images: string[] }>;
  improveImagePrompt(prompt: string, images?: string[]): Promise<string>;
  translateText(text: string, targetLanguage: string): Promise<string>;

  /**
   * Get recommended posting times - AI-powered with engagement data
   * @param platform - Target platform (facebook, instagram, tiktok, google)
   * @param daysRange - Number of days to suggest times for
   * @param timezone - User's timezone
   * @param engagementData - Historical engagement data for AI analysis (optional)
   */
  getRecommendedTimes(
    platform: string,
    daysRange?: number,
    timezone?: string,
    engagementData?: EngagementDataForAI
  ): Promise<RecommendedTimeSlot[]>;
}

const DEFAULT_GENERATION_CONFIG: GenerationConfig = {
  temperature: 0.7,
  topK: 40,
  topP: 0.95,
  maxOutputTokens: 1024,
};

export class GeminiAdapter implements IGeminiAdapter {
  private model: GenerativeModel | null = null;
  private useWorkerProxy = false;

  constructor(private readonly logger: ILogger) {
    this.initializeClient();
  }

  private initializeClient(): void {
    // Ưu tiên dùng Worker proxy nếu có config
    if (config.geminiWorkerUrl && config.geminiWorkerSecret) {
      this.useWorkerProxy = true;
      this.logger.info('Gemini AI using Worker Proxy', {
        action: 'gemini_init',
        metadata: { workerUrl: config.geminiWorkerUrl },
      });
      
      // Also initialize direct API as fallback if key is available
      if (config.geminiApiKey) {
        try {
          const genAI = new GoogleGenerativeAI(config.geminiApiKey);
          this.model = genAI.getGenerativeModel({
            model: 'gemini-2.5-flash',
            generationConfig: DEFAULT_GENERATION_CONFIG,
          });
          this.logger.info('Gemini direct API initialized as fallback', {
            action: 'gemini_init_fallback',
          });
        } catch (error) {
          this.logger.warn('Failed to initialize direct Gemini API fallback', {
            action: 'gemini_init_fallback_failed',
            metadata: { error: error instanceof Error ? error.message : 'Unknown error' },
          });
        }
      }
      
      return;
    }

    // Fallback to direct API if no Worker config
    if (!config.geminiApiKey) {
      this.logger.warn('Gemini API not configured (no Worker URL or API Key)', {
        action: 'gemini_init',
      });
      return;
    }

    try {
      const genAI = new GoogleGenerativeAI(config.geminiApiKey);
      this.model = genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        generationConfig: DEFAULT_GENERATION_CONFIG,
      });
      this.logger.info('Gemini AI initialized with direct API', {
        action: 'gemini_init',
      });
    } catch (error) {
      this.logger.error('Failed to initialize Gemini AI', {
        action: 'gemini_init',
        metadata: { error: error instanceof Error ? error.message : 'Unknown error' },
      });
    }
  }

  /**
   * Call Cloudflare Worker Proxy API
   */
  private async callWorkerAPI(endpoint: string, method = 'GET', body?: any): Promise<any> {
    const url = `${config.geminiWorkerUrl}${endpoint}`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Worker-Secret': config.geminiWorkerSecret,
    };

    const options: RequestInit = { method, headers };
    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorPayload = errorData?.error ?? errorData;
      const errorMessage =
        typeof errorPayload === 'string' ? errorPayload : JSON.stringify(errorPayload || {});
      throw new DomainError({
        code: ErrorCode.PLATFORM_ERROR,
        severity: ErrorSeverity.HIGH,
        safeMessage: errorMessage || `Worker API Error: ${response.status}`,
        context: { requestId: '', businessId: 'system', platform: 'ai', action: 'worker_api_call' },
        isRecoverable: true,
      });
    }

    return response.json();
  }

  /**
   * Generate content via Worker API
   */
  private async generateContentViaWorker(
    prompt: string,
    config?: GenerationConfig
  ): Promise<string> {
    const data = await this.callWorkerAPI(`/v1/models/gemini-2.5-flash:generateContent`, 'POST', {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: config?.temperature ?? DEFAULT_GENERATION_CONFIG.temperature,
        maxOutputTokens: config?.maxOutputTokens ?? DEFAULT_GENERATION_CONFIG.maxOutputTokens,
      },
    });

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new DomainError({
        code: ErrorCode.PLATFORM_ERROR,
        severity: ErrorSeverity.HIGH,
        safeMessage: 'No content generated from Worker API',
        context: { requestId: '', businessId: 'system', platform: 'ai', action: 'generate_content' },
        isRecoverable: true,
      });
    }
    return text.trim();
  }

  /**
   * Improve image prompt - translate to English and optimize for AI image generation
   * Method riêng biệt, không dùng enhanceText để tránh social media context
   */
  /**
   * Improve image prompt - translate to English and optimize for AI image generation
   * Method riêng biệt, không dùng enhanceText để tránh social media context
   * Hỗ trợ Multimodal (Image + Text)
   */
  public async improveImagePrompt(prompt: string, images: string[] = []): Promise<string> {
    const hasImages = images && images.length > 0;

    let systemPrompt = `You are an expert at writing prompts for AI image generation (Stable Diffusion, DALL-E, Midjourney).

Your task:
1. Translate the following prompt to English (if not already in English)
2. Enhance it to be more descriptive and specific for AI image generation
3. Keep the core subject/idea EXACTLY as intended by the user
4. Add helpful details about style, lighting, composition if not specified
5. Keep it concise (max 100 words)

IMPORTANT: 
- Output ONLY the improved English prompt
- No explanations, no introductions, no questions
- Do NOT change the subject matter

Original prompt: "${prompt}"`;

    if (hasImages) {
      systemPrompt = `You are an expert at analyzing images and creating prompts for AI image generation.

Your task:
1. Analyze the attached image(s) deeply.
2. Read the user's instructions: "${prompt}"
3. Create a NEW, detailed image generation prompt that combines the visual elements/style of the reference images with the user's request.
4. If the user wants to "combine" or "modify" the images, describe the desired result vividly.
5. Output ONLY the improved English prompt.
6. Max 150 words.`;
    }

    try {
      const parts: any[] = [{ text: systemPrompt }];

      if (hasImages) {
        images.forEach((img) => {
          const match = img.match(/^data:(image\/[a-z]+);base64,(.+)$/);
          if (match) {
            parts.push({
              inlineData: {
                mimeType: match[1],
                data: match[2],
              },
            });
          }
        });
      }

      // Handles Worker Proxy logic
      if (this.useWorkerProxy) {
        const data = await this.callWorkerAPI(
          `/v1beta/models/gemini-2.5-flash:generateContent`, // Use Gemini 2.5 Flash from user list
          'POST',
          {
            contents: [{ parts }],
            generationConfig: {
              temperature: DEFAULT_GENERATION_CONFIG.temperature,
              maxOutputTokens: DEFAULT_GENERATION_CONFIG.maxOutputTokens,
            },
          }
        );

        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
          throw new DomainError({
            code: ErrorCode.PLATFORM_ERROR,
            severity: ErrorSeverity.HIGH,
            safeMessage: 'No content generated',
            context: { requestId: '', businessId: 'system', platform: 'ai', action: 'generate_content_with_media' },
            isRecoverable: true,
          });
        }
        return text.trim();
      }
      if (!this.model) {
        return prompt;
      }
      const result = await this.model.generateContent({ contents: [{ role: 'user', parts }] });
      return result.response.text().trim() || prompt;
    } catch (error) {
      this.logger.error('Failed to improve image prompt', {
        action: 'gemini_improve_prompt',
        metadata: { error: error instanceof Error ? error.message : 'Unknown', hasImages },
      });
      return prompt;
    }
  }

  /**
   * Translate text to target language
   */
  public async translateText(text: string, targetLanguage: string): Promise<string> {
    const prompt = `You are a professional social media content translator.
        
Task: Translate the following text to ${targetLanguage}.
Context: A social media post (Facebook, Instagram, etc.).
Requirements:
- Maintain the original tone, emotion, and style.
- Keep all emojis and hashtags exactly as they are (unless the hashtag needs translation for context, but usually keep them).
- Output ONLY the translated text. No "Here is the translation:" or quotes.

Text to translate:
"${text}"`;

    try {
      // Handles Worker Proxy logic
      if (this.useWorkerProxy) {
        return await this.generateContentViaWorker(prompt, {
          temperature: 0.3,
          maxOutputTokens: 2048,
        });
      }

      // Direct Google SDK logic
      if (!this.model) {
        return text;
      }

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      return response.trim();
    } catch (error) {
      this.logger.error('Failed to translate text', {
        action: 'gemini_translate',
        metadata: {
          error: error instanceof Error ? error.message : 'Unknown error',
          targetLanguage,
        },
      });
      throw error;
    }
  }

  /**
   * Enhance/rewrite text với platform-specific optimization
   */
  public async enhanceText(
    text: string,
    platform: string,
    businessContext?: BusinessContext,
    options?: AIOptions,
    intentRules?: string
  ): Promise<string> {
    const prompt = this.buildEnhancePrompt(text, platform, businessContext, options, intentRules);

    try {
      // Use Worker proxy if available
      if (this.useWorkerProxy) {
        const response = await this.generateContentViaWorker(prompt);
        return response || text;
      }

      // Fallback to SDK
      if (!this.model) {
        return this.fallbackEnhanceText(text, platform);
      }

      const result = await this.model.generateContent(prompt);
      const response = result.response.text().trim();
      return response || text;
    } catch (error) {
      // If worker failed and we have direct API model, try direct API as fallback
      if (this.useWorkerProxy && this.model) {
        try {
          this.logger.warn('Worker proxy failed, falling back to direct Gemini API', {
            action: 'gemini_fallback',
            platform,
          });
          
          const result = await this.model.generateContent(prompt);
          const response = result.response.text().trim();
          return response || text;
        } catch (directError) {
          this.logger.error('Direct Gemini API also failed', {
            action: 'gemini_direct_failed',
            platform,
            metadata: { 
              workerError: error instanceof Error ? error.message : 'Unknown error',
              directError: directError instanceof Error ? directError.message : 'Unknown error'
            },
          });
        }
      }

      this.logger.error('Gemini enhanceText failed', {
        action: 'gemini_enhance',
        platform,
        metadata: { error: error instanceof Error ? error.message : 'Unknown error' },
      });
      return this.fallbackEnhanceText(text, platform);
    }
  }

  /**
   * Generate hashtags với platform-specific rules
   */
  public async generateHashtags(
    content: string,
    platform: string,
    count: number,
    businessContext?: BusinessContext
  ): Promise<string[]> {
    const prompt = `Generate exactly ${count} relevant hashtags for the following social media post. 
The hashtags should be:
- Relevant to the content
- Mix of popular and niche tags
- Without the # symbol
- Single words or short phrases (no spaces, use camelCase if needed)

Post content: "${content}"

Respond with ONLY the hashtags, one per line, no numbering or explanations.`;

    try {
      let response: string;

      // Use Worker proxy if available
      if (this.useWorkerProxy) {
        response = await this.generateContentViaWorker(prompt);
      } else if (this.model) {
        const result = await this.model.generateContent(prompt);
        response = result.response.text().trim();
      } else {
        return this.fallbackGenerateHashtags(content, count);
      }

      const hashtags = response
        .split('\n')
        .map((tag) => tag.trim().replace(/^#/, ''))
        .filter((tag) => tag.length > 0)
        .slice(0, count)
        .map((tag) => `#${tag}`);

      return hashtags.length > 0 ? hashtags : this.fallbackGenerateHashtags(content, count);
    } catch (error) {
      this.logger.error('Gemini generateHashtags failed', {
        action: 'gemini_hashtags',
        metadata: { count, error: error instanceof Error ? error.message : 'Unknown error' },
      });
      return this.fallbackGenerateHashtags(content, count);
    }
  }

  /**
   * Suggest captions với tone variations
   */
  public async suggestCaptions(
    topic: string,
    platform: string,
    businessContext?: BusinessContext
  ): Promise<string[]> {
    const prompt = `Generate 5 creative, engaging social media captions for the following context/topic.
Each caption should:
- Be ready to post
- Include 1-2 relevant emojis
- Be between 50-150 characters
- Have a call-to-action or question to encourage engagement

Context: "${topic}"

Respond with ONLY the 5 captions, one per line, no numbering.`;

    try {
      let response: string;

      // Use Worker proxy if available
      if (this.useWorkerProxy) {
        response = await this.generateContentViaWorker(prompt);
      } else if (this.model) {
        const result = await this.model.generateContent(prompt);
        response = result.response.text().trim();
      } else {
        return this.fallbackSuggestCaptions(topic);
      }

      const captions = response
        .split('\n')
        .map((cap) => cap.trim())
        .filter((cap) => cap.length > 0)
        .slice(0, 5);

      return captions.length > 0 ? captions : this.fallbackSuggestCaptions(topic);
    } catch (error) {
      this.logger.error('Gemini suggestCaptions failed', {
        action: 'gemini_captions',
        metadata: { error: error instanceof Error ? error.message : 'Unknown error' },
      });
      return this.fallbackSuggestCaptions(topic);
    }
  }

  // === Prompt Building Helper ===

  private buildEnhancePrompt(
    text: string,
    platform: string,
    businessContext?: BusinessContext,
    options?: AIOptions,
    intentRules?: string
  ): string {
    const guidelines =
      PLATFORM_GUIDELINES[platform as keyof typeof PLATFORM_GUIDELINES] ||
      PLATFORM_GUIDELINES.facebook;

    let contextInfo = 'CONTEXT: General social media post';
    if (businessContext && (businessContext.businessName || businessContext.category)) {
      const { category, businessName, brandVoice, specialties, cuisine, location } =
        businessContext;
      contextInfo = `business_profile:
  type: "${category || 'General Business'}"
  name: "${businessName || 'Business'}"
  voice: "${options?.tone || brandVoice || 'friendly'}"
  specialties: "${specialties?.join(', ') || 'N/A'}"
  cuisine: "${cuisine || 'N/A'}"
  location: "${location?.district || ''} ${location?.city || ''}"`;
    }

    // Map abstract options to concrete instructions
    let lengthInstr = `Length: ${guidelines.idealLength}`;
    if (options?.length) {
      // Fix: Cast to string to handle case sensitivity issues from frontend
      switch ((options.length as string).toLowerCase()) {
        case 'short':
          lengthInstr = 'Length: VERY SHORT. Maximum 280 characters. Be concise and punchy.';
          break;
        case 'shorter':
          lengthInstr =
            'Length: SHORTER than original. Condense the text, remove redundancy, keep core message.';
          break;
        case 'medium':
          lengthInstr = 'Length: Medium. Approx 100-200 words. Balanced depth.';
          break;
        case 'long':
          lengthInstr = 'Length: Long. Detailed and comprehensive. Over 300 words.';
          break;
        case 'longer':
          lengthInstr =
            'Length: LONGER than original. Elaborate, add details, and expand on the ideas.';
          break;
        default:
          lengthInstr = `Length: ${options.length} (Adjust based on platform ideal: ${guidelines.idealLength})`;
      }
    }

    const emojiInstr = options?.emojiLevel
      ? `Emoji Level: ${options.emojiLevel}`
      : `Emoji Usage: ${guidelines.emojiCount}`;

    let ctaInstr = 'Call to Action: Add a strong CTA if appropriate';
    if (options?.ctaStyle) {
      ctaInstr = `Call to Action: Style "${options.ctaStyle}"${options.ctaPosition ? ` (Position: ${options.ctaPosition})` : ''}`;
    } else if (options?.tone === 'Sales' || options?.intent === 'Sales') {
      ctaInstr = 'Call to Action: Strong Sales/Conversion focus';
    }

    const hashtagInstr = options?.integrateHashtags
      ? `Hashtags: INTEGRATE 3-5 relevant hashtags naturally at the end (or inline if appropriate).`
      : `Hashtags: DO NOT include hashtags in the text block (unless explicitly asked).`;

    // Platform specific rules from capabilities (OCP compliance)
    // Handle 'original' or unknown platforms by falling back to facebook
    const safePlatform = platform === 'original' ? 'facebook' : platform;
    let specificRules = '';
    try {
      const capabilities = PlatformCapabilitiesFactory.getCapabilities(safePlatform);
      specificRules = capabilities.getAIPlatformRules();
    } catch {
      // Fallback for unknown platforms
      specificRules = '';
    }

    return `Role: Expert Social Media Copywriter (Native efficiency in all languages)
Task: Enhance/Rewrite the provided text for ${platform.toUpperCase()}.

Input Data:
${contextInfo}

Target Platform Guidelines (${platform.toUpperCase()}):
- ${lengthInstr}
- Style: ${guidelines.style}
- Structure: ${guidelines.structure}
- ${emojiInstr}
- Tone: ${options?.tone || guidelines.tone}
- ${ctaInstr}
${options?.intent ? `- Intent: ${options.intent}` : ''}
${intentRules ? `- Intent Rules: ${intentRules}` : ''}

${specificRules}

Original Text:
"""
${text}
"""

Critical Instructions:
1. LANGUAGE:
   - DETECT the language of the Original Text.
   - WRITE the output primarily in THAT SAME LANGUAGE.
   - Do NOT translate unless the task explicitly asks for it.
   - Ensure native-level natural phrasing (e.g., if Vietnamese, use natural particles like 'nhé', 'ạ', 'nha').

2. CONTENT QUALITY:
   - Improve flow, engagement, and clarity.
   - Incorporate the 'context_profile' naturally if relevant (don't force it).
   - Use emojis strategically as per 'Emoji Level' setting.
   - Execute the requested 'Call to Action' style.

3. FORMATTING (Important - Use Markdown):
   - Use **bold** for emphasis on key points or important information
   - Use *italic* for subtle emphasis or quotes
   - Use bullet points (•) for unordered lists
   - Use numbered lists (1., 2., 3.) for ordered lists
   - Use line breaks strategically for readability
   - Return ONLY the enhanced content string.
   - NO introductory text (e.g. "Here is the post...").
   - ${hashtagInstr}

Output:`;
  }

  // === Fallback Methods ===

  private fallbackEnhanceText(text: string, platform: string): string {
    // Return original text unchanged when AI is unavailable
    return text;
  }

  private fallbackGenerateHashtags(content: string, count: number): string[] {
    const words = content
      .toLowerCase()
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .split(/\s+/)
      .filter((word) => word.length > 3)
      .slice(0, count);

    const hashtags = words.map((word) => `#${word}`);
    const popularTags = ['#instagood', '#photooftheday', '#trending', '#viral', '#fyp'];
    const needed = count - hashtags.length;

    if (needed > 0) {
      hashtags.push(...popularTags.slice(0, needed));
    }

    return hashtags.slice(0, count);
  }

  private fallbackSuggestCaptions(context: string): string[] {
    return [
      `✨ ${context || 'New post'} | #lifestyle`,
      `📸 ${context || 'Captured this moment'} | What do you think?`,
      `💫 ${context || 'Something special'} | Double tap if you agree!`,
      `🌟 ${context || 'Check this out'} | Tag someone who needs to see this`,
      `📍 ${context || 'Here we go'} | Save for later!`,
    ];
  }

  /**
   * Generate image using Gemini Nano Banana (gemini-2.5-flash-image)
   * Simple payload as per official docs - no imageGenerationConfig
   */
  public async generateImage(
    text: string,
    style: 'realistic' | 'illustration' | 'artistic' | 'minimal' = 'realistic',
    aspectRatio: '1:1' | '16:9' | '9:16' = '1:1',
    count = 1
  ): Promise<{ prompt: string; images: string[] }> {
    // Gửi prompt gốc - không thêm style instructions để giữ đúng ý người dùng
    if (!this.useWorkerProxy) {
      throw new DomainError({
        code: ErrorCode.OPERATION_NOT_SUPPORTED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Image generation requires Worker proxy',
        context: { requestId: '', businessId: 'system', platform: 'ai', action: 'generate_image' },
        isRecoverable: false,
      });
    }

    // Simple payload as per Gemini docs - no imageGenerationConfig
    const response = await this.callWorkerAPI(
      '/v1beta/models/gemini-2.5-flash-image:generateContent',
      'POST',
      {
        contents: [
          {
            parts: [{ text }],
          },
        ],
      }
    );

    // Extract images from all candidates
    // Gemini returns text + image together, we only extract images
    const images: string[] = [];
    const candidates = response.candidates || [];

    for (const candidate of candidates) {
      const parts = candidate.content?.parts || [];
      for (const part of parts) {
        if (part.inlineData?.mimeType?.startsWith('image/')) {
          images.push(`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`);
        }
        // Log text parts for debugging
        if (part.text) {
          this.logger.info('Gemini also returned text', {
            action: 'gemini_image_text_part',
            metadata: { text: part.text.substring(0, 100) },
          });
        }
      }
    }

    if (images.length === 0) {
      this.logger.error('No image in response', {
        action: 'gemini_image_no_output',
        metadata: {
          response: JSON.stringify(response).substring(0, 500),
          candidatesCount: candidates.length,
        },
      });
      throw new DomainError({
        code: ErrorCode.PLATFORM_ERROR,
        severity: ErrorSeverity.HIGH,
        safeMessage: 'No image generated - check quota or API key',
        context: { requestId: '', businessId: 'system', platform: 'ai', action: 'generate_image' },
        isRecoverable: true,
      });
    }

    return {
      prompt: text,
      images,
    };
  }

  /**
   * Get recommended posting times - AI-powered with engagement data analysis
   *
   * Algorithm priority:
   * 1. User's historical engagement data (if available) - highest accuracy
   * 2. AI Gemini analysis combining user data + platform best practices
   * 3. Platform best practices fallback (if no user data)
   *
   * Returns exactly 2 time slots per day requested
   */
  public async getRecommendedTimes(
    platform: string,
    daysRange = 1,
    timezone = 'Asia/Ho_Chi_Minh',
    engagementData?: EngagementDataForAI
  ): Promise<RecommendedTimeSlot[]> {
    const now = new Date();
    const targetCount = daysRange * 2; // 2 slots per day

    // Platform best practice hours (fallback)
    const peakHoursByPlatform: Record<string, number[]> = {
      facebook: [9, 13, 16, 19], // 9AM, 1PM, 4PM, 7PM
      instagram: [8, 12, 17, 21], // 8AM, 12PM, 5PM, 9PM
      tiktok: [7, 12, 19, 22], // 7AM, 12PM, 7PM, 10PM
      google: [10, 14, 17, 19], // 10AM, 2PM, 5PM, 7PM
    };

    // If we have engagement data, use AI to analyze it
    if (engagementData && engagementData.totalPosts >= 5) {
      try {
        const aiSuggestions = await this.analyzeEngagementWithAI(
          platform,
          daysRange,
          timezone,
          engagementData,
          now
        );
        if (aiSuggestions.length >= targetCount) {
          return aiSuggestions.slice(0, targetCount);
        }
        // Fallback if AI returns fewer results
      } catch (error) {
        this.logger.warn('AI analysis failed, using fallback', {
          action: 'gemini_recommended_times_ai_fallback',
          metadata: { error: error instanceof Error ? error.message : 'Unknown' },
        });
      }
    }

    // If we have some engagement data but not enough for full AI, use data-driven approach
    if (engagementData && engagementData.topPerformingHours.length > 0) {
      return this.generateFromUserData(platform, daysRange, engagementData, now, targetCount);
    }

    // Fallback: Platform best practices
    return this.generateFromBestPractices(
      platform,
      daysRange,
      peakHoursByPlatform[platform] || peakHoursByPlatform.facebook,
      now,
      targetCount
    );
  }

  /**
   * Use Gemini AI to analyze engagement data and suggest optimal times
   */
  private async analyzeEngagementWithAI(
    platform: string,
    daysRange: number,
    timezone: string,
    engagementData: EngagementDataForAI,
    now: Date
  ): Promise<RecommendedTimeSlot[]> {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    // Prepare engagement summary for AI
    const topHoursDesc = engagementData.topPerformingHours
      .slice(0, 10)
      .map(
        (h) =>
          `${dayNames[h.dayOfWeek]} ${h.hour}:00 (avg engagement: ${h.avgEngagement.toFixed(2)})`
      )
      .join('\n');

    const hourlyStatsDesc = engagementData.hourlyStats
      .filter((s) => s.totalPosts > 0)
      .slice(0, 20)
      .map(
        (s) =>
          `${dayNames[s.dayOfWeek]} ${s.hour}:00: ${s.totalPosts} posts, ${s.avgEngagementRate.toFixed(2)} engagement rate`
      )
      .join('\n');

    const prompt = `You are an expert social media analyst. Analyze the user's posting history and suggest optimal posting times.

PLATFORM: ${platform.toUpperCase()}
TIMEZONE: ${timezone}
CURRENT DATE: ${now.toISOString().split('T')[0]}
DAYS TO SUGGEST: ${daysRange}
SLOTS NEEDED: ${daysRange * 2} (2 per day)

USER'S ENGAGEMENT DATA:
Total Posts Analyzed: ${engagementData.totalPosts}

Top Performing Time Slots:
${topHoursDesc}

Hourly Statistics:
${hourlyStatsDesc}

PLATFORM BEST PRACTICES:
- Facebook: Best times are 9AM-12PM and 1PM-4PM on weekdays
- Instagram: Best times are 11AM-1PM and 7PM-9PM
- TikTok: Best times are 7AM-9AM, 12PM-3PM, and 7PM-11PM
- Google Business: Best times are 10AM-12PM and 2PM-4PM

TASK:
Based on the user's actual engagement data combined with platform best practices, suggest the ${daysRange * 2} best posting times for the next ${daysRange} day(s).

For each suggestion, consider:
1. User's historical performance at that time
2. Day of week patterns
3. Platform-specific peak times
4. Avoid suggesting times that already passed today

RESPONSE FORMAT (JSON array only, no explanations):
[
  {
    "hour": 9,
    "dayOffset": 0,
    "score": 95,
    "reasoning": "Your data shows 40% higher engagement at this time"
  }
]

Only output valid JSON array. No markdown, no explanation text.`;

    try {
      let response: string;

      if (this.useWorkerProxy) {
        response = await this.generateContentViaWorker(prompt, {
          temperature: 0.3,
          maxOutputTokens: 1024,
        });
      } else if (this.model) {
        const result = await this.model.generateContent(prompt);
        response = result.response.text().trim();
      } else {
        throw new DomainError({
          code: ErrorCode.INTERNAL_ERROR,
          severity: ErrorSeverity.HIGH,
          safeMessage: 'No AI model available',
          context: { requestId: '', businessId: 'system', platform: 'ai', action: 'get_posting_times' },
          isRecoverable: false,
        });
      }

      const cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      const suggestions = JSON.parse(cleanResponse) as {
        hour: number;
        dayOffset: number;
        score: number;
        reasoning: string;
      }[];

      return suggestions
        .map((s) => {
          const date = new Date(now);
          date.setDate(date.getDate() + s.dayOffset);
          date.setHours(s.hour, 0, 0, 0);

          // Skip past times
          if (date <= now) {
            date.setDate(date.getDate() + 1);
          }

          return {
            time: date.toISOString(),
            label: this.formatTimeLabel(date),
            description: s.reasoning || `AI-optimized time for ${platform}`,
            score: Math.min(100, Math.max(0, s.score)),
            source: 'ai_analysis' as const,
            reasoning: s.reasoning,
          };
        })
        .filter((s) => new Date(s.time) > now);
    } catch (error) {
      this.logger.error('Failed to parse AI suggestions', {
        action: 'gemini_parse_error',
        metadata: { error: error instanceof Error ? error.message : 'Unknown' },
      });
      throw error;
    }
  }

  /**
   * Generate suggestions based on user's historical data
   */
  private generateFromUserData(
    platform: string,
    daysRange: number,
    engagementData: EngagementDataForAI,
    now: Date,
    targetCount: number
  ): RecommendedTimeSlot[] {
    const suggestions: RecommendedTimeSlot[] = [];
    const topHours = engagementData.topPerformingHours;

    let dayOffset = 0;
    const maxDays = daysRange + 7;

    while (suggestions.length < targetCount && dayOffset < maxDays) {
      const date = new Date(now);
      date.setDate(date.getDate() + dayOffset);
      const dayOfWeek = date.getDay();

      // Find best hours for this day of week from user data
      const hoursForDay = topHours
        .filter((h) => h.dayOfWeek === dayOfWeek)
        .sort((a, b) => b.avgEngagement - a.avgEngagement);

      for (const hourData of hoursForDay) {
        if (suggestions.length >= targetCount) {
          break;
        }

        const dt = new Date(date);
        dt.setHours(hourData.hour, 0, 0, 0);

        // Only future times
        const minFutureTime = new Date(now.getTime() + 15 * 60 * 1000);
        if (dt <= minFutureTime) {
          continue;
        }

        const iso = dt.toISOString();
        if (!suggestions.some((s) => s.time === iso)) {
          suggestions.push({
            time: iso,
            label: this.formatTimeLabel(dt),
            description: `Based on your ${hourData.avgEngagement.toFixed(1)}x higher engagement at this time`,
            score: Math.min(95, 70 + Math.floor(hourData.avgEngagement * 10)),
            source: 'user_data',
            reasoning: `Historical data shows strong performance with ${engagementData.hourlyStats.find((s) => s.hour === hourData.hour && s.dayOfWeek === dayOfWeek)?.totalPosts || 0} posts analyzed`,
          });
        }
      }

      dayOffset++;
    }

    // Sort by time
    suggestions.sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());

    return suggestions.slice(0, targetCount);
  }

  /**
   * Generate suggestions based on platform best practices (fallback)
   */
  private generateFromBestPractices(
    platform: string,
    daysRange: number,
    peakHours: number[],
    now: Date,
    targetCount: number
  ): RecommendedTimeSlot[] {
    const suggestions: RecommendedTimeSlot[] = [];
    let dayOffset = 0;
    const maxDays = daysRange + 7;

    while (suggestions.length < targetCount && dayOffset < maxDays) {
      const date = new Date(now);
      date.setDate(date.getDate() + dayOffset);

      for (const hour of peakHours) {
        if (suggestions.length >= targetCount) {
          break;
        }

        const dt = new Date(date);
        dt.setHours(hour, 0, 0, 0);

        // Only future times (at least 15 min from now)
        const minFutureTime = new Date(now.getTime() + 15 * 60 * 1000);
        if (dt <= minFutureTime) {
          continue;
        }

        const iso = dt.toISOString();
        if (!suggestions.some((s) => s.time === iso)) {
          suggestions.push({
            time: iso,
            label: this.formatTimeLabel(dt),
            description: `Industry-standard peak time for ${platform}`,
            score: 75 + Math.floor(Math.random() * 10),
            source: 'platform_best_practice',
            reasoning: `Based on ${platform} platform best practices for engagement`,
          });
        }
      }

      dayOffset++;
    }

    // Sort by time
    suggestions.sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());

    return suggestions.slice(0, targetCount);
  }

  private formatTimeLabel(date: Date): string {
    const options: Intl.DateTimeFormatOptions = {
      weekday: 'short',
      month: '2-digit',
      day: '2-digit',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    };
    return date.toLocaleDateString('en-US', options);
  }
}
