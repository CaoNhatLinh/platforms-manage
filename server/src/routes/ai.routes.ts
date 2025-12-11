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

export default router;