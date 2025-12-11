import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.middleware';
import { verifyAuth } from '../controllers/features/auth/auth.controller';

const router = Router();


router.get('/verify', verifyToken, verifyAuth);

export default router;