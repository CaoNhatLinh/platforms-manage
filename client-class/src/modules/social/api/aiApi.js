import { apiPath, withQuery } from './apiPath';

export const aiApi = {
    AI_CONFIG: apiPath('ai', 'config'),
    AI_ENHANCE_TEXT: apiPath('ai', 'enhance-text'),
    AI_GENERATE_HASHTAGS: apiPath('ai', 'generate-hashtags'),
    AI_SUGGEST_CAPTIONS: apiPath('ai', 'suggest-captions'),
    AI_GENERATE_IMAGE: apiPath('ai', 'generate-image'),
    AI_IMPROVE_IMAGE_PROMPT: apiPath('ai', 'improve-image-prompt'),
    AI_RECOMMENDED_TIMES: (platform, daysRange) =>
        withQuery(apiPath('ai', 'recommended-times'), { platform, daysRange }),
    AI_TRANSLATE_TEXT: apiPath('ai', 'translate-text'),
};
