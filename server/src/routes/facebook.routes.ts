import { Router } from 'express';
import { facebookController } from '../controllers/facebook.controller';
import { verifyToken } from '../middlewares/auth.middleware';
import { upload } from '../middlewares/upload.middleware';

const router = Router();

// Apply authentication middleware
router.use(verifyToken);

// ============================================
// Pages Routes
// ============================================
router.get('/pages', facebookController.getPages);

// ============================================
// Posts Routes
// ============================================
router.get('/pages/:pageId/posts', facebookController.getPosts);
router.post('/pages/:pageId/posts', facebookController.createPost);

// ============================================
// Insights Routes
// ============================================
router.get('/pages/:pageId/insights', facebookController.getInsights);

// ============================================
// Media Upload Routes
// ============================================
// Photo upload
router.post('/pages/:pageId/photos', upload.single('file'), facebookController.uploadPhoto);

// Video resumable upload
router.post('/pages/:pageId/videos/resumable/init', facebookController.initVideoUpload);
router.post('/pages/:pageId/videos/resumable/upload', upload.single('chunk'), facebookController.uploadVideoChunk);
router.post('/pages/:pageId/videos/resumable/finish', facebookController.finishVideoUpload);

export default router;