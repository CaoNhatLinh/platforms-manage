import { Router } from 'express';
import { facebookController } from '../controllers/facebook.controller';
import { verifyToken } from '../middlewares/auth.middleware';

const router = Router();

router.use(verifyToken);

router.post('/publish', facebookController.publishToInstagram);

export default router;
