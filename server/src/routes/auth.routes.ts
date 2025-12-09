import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.middleware';
import * as authController from '../controllers/auth.controller';

const router = Router();


router.get('/verify', verifyToken, authController.verifyAuth);

export default router;