import { Router } from 'express';

import { bulkCreateController } from '../controllers/features/bulk/bulk.controller';
import { verifyToken } from '../middlewares/auth.middleware';
import { requireAuth } from '../middlewares/requireAuth.middleware';
import { uploadMiddleware } from '../middlewares/upload.middleware';

const router = Router();

router.use(verifyToken);
router.use(requireAuth);

router.post('/create', uploadMiddleware.array('files'), bulkCreateController.createBulk);
router.post('/retry', bulkCreateController.retryFailed);
router.get('/history', bulkCreateController.getTaskHistory);
router.get('/task/:taskId', bulkCreateController.getTaskStatus);
router.delete('/task/:taskId', bulkCreateController.deleteTask);
router.delete('/history/clear', bulkCreateController.clearHistory);

export default router;
