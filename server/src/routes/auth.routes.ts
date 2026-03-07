import { Router } from 'express';

import { verifyAuth } from '../controllers/features/auth/auth.controller';
import { verifyToken } from '../middlewares/auth.middleware';

const router = Router();

router.get('/verify', verifyToken, verifyAuth);

export default router;
