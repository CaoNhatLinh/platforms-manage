import express from 'express';

import { aiController } from '../controllers/features/ai/ai.controller';
import { verifyToken } from '../middlewares/auth.middleware';

const router = express.Router();

router.use(verifyToken);

router.post('/enhance-text', aiController.enhanceText);

router.post('/generate-hashtags', aiController.generateHashtags);

router.post('/suggest-captions', aiController.suggestCaptions);

router.get('/config', aiController.getConfig);

router.post('/config', aiController.saveConfig);

router.post('/generate-image', aiController.generateImage);

router.post('/improve-image-prompt', aiController.improveImagePrompt);

router.post('/translate-text', aiController.translateText);

router.get('/recommended-times', aiController.getRecommendedTimes);

export default router;
