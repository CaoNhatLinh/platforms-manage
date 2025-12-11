import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.middleware';
import { userController } from '../controllers/features/user/user.controller';

const router = Router();
router.use(verifyToken);
router.get('/profile', userController.getProfile);
router.put('/profile', userController.updateProfile);
router.get('/stats', userController.getStats);
router.delete('/account', userController.deleteAccount);


export default router;
