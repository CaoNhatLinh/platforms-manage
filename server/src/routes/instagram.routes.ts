import { Router } from 'express';
import { igPostsController } from '../controllers/platforms/meta/instagram';
import { verifyToken } from '../middlewares/auth.middleware';

const router = Router();

// Apply authentication middleware
router.use(verifyToken);

// ============================================
// Instagram Posts Routes
// ============================================
router.post('/publish', igPostsController.publishToInstagram);

export default router;
