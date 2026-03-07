
import { Router } from 'express';

import { container } from '../infrastructure/di/container';
import { verifyToken } from '../middlewares/auth.middleware';
import { requireAuth } from '../middlewares/requireAuth.middleware';

const router = Router();

router.use(verifyToken);
router.use(requireAuth);

router.use('/', container.placeholderPresetController.getRouter());

export default router;
