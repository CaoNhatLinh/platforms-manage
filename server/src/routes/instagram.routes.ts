import { Router } from 'express';
import { instagramPostsController } from '../controllers/features/posts/instagram.posts.controller';
import { verifyToken } from '../middlewares/auth.middleware';

const router = Router();

// Apply authentication middleware
router.use(verifyToken);

// ============================================
// Instagram Posts Routes
// ============================================
router.post('/publish', instagramPostsController.publishToInstagram);

export default router;
