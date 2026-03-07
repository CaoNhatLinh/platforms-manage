import { Router } from 'express';

import { mediaController } from '../controllers/features/media/media.controller';
import { verifyToken } from '../middlewares/auth.middleware';
import { requireAuth } from '../middlewares/requireAuth.middleware';

const router = Router();

router.use(verifyToken);
router.use(requireAuth);

router.get('/:id', mediaController.getMedia);
router.delete('/:id', mediaController.deleteMedia);

export default router;
