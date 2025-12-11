import { Router } from 'express';
import { facebookPostsController } from '../controllers/features/posts/facebook.posts.controller';
import { socialAccountsController } from '../controllers/features/accounts/accounts.controller';
import { mediaController } from '../controllers/features/media/media.controller';
import { verifyToken } from '../middlewares/auth.middleware';
import { upload } from '../middlewares/upload.middleware';

const router = Router();

// Apply authentication middleware
router.use(verifyToken);

// ============================================
// Pages Routes
// ============================================
router.get('/pages', socialAccountsController.getFacebookPages);

// ============================================
// Posts Routes
// ============================================
router.get('/pages/:pageId/posts', facebookPostsController.getPosts);
router.post('/pages/:pageId/posts', facebookPostsController.createPost);

// ============================================
// Insights Routes (legacy - use /api/insights instead)
// ============================================
// Removed: insightsController.getInsights - use /api/insights/page/:accountId/overview

// ============================================
// Media Upload Routes
// ============================================
// Photo upload
router.post('/pages/:pageId/photos', upload.single('file'), mediaController.uploadPhoto);

// Video resumable upload
router.post('/pages/:pageId/videos/resumable/init', mediaController.initVideoUpload);
router.post('/pages/:pageId/videos/resumable/upload', upload.single('chunk'), mediaController.uploadVideoChunk);
router.post('/pages/:pageId/videos/resumable/finish', mediaController.finishVideoUpload);

export default router;