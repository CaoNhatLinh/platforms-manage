import { Router } from 'express';

import { notificationsController } from '../controllers/features/notifications/notifications.controller';
import { verifyToken } from '../middlewares/auth.middleware';

const router = Router();

router.use(verifyToken);

router.get('/unread', notificationsController.getUnread);
router.patch('/:id/read', notificationsController.markAsRead);
router.patch('/read-all', notificationsController.markAllAsRead);

export default router;
