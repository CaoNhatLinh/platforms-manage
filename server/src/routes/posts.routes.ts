import { Router } from 'express';

import { postsController } from '../controllers/features/posts/posts.controller';
import { verifyToken } from '../middlewares/auth.middleware';
import { requireAuth } from '../middlewares/requireAuth.middleware';
import { uploadMiddleware } from '../middlewares/upload.middleware';
import { validatePublishRules } from '../middlewares/validation.middleware';

const router = Router();
router.use(verifyToken);
router.use(requireAuth);
router.get('/drafts', postsController.getDrafts);
router.delete('/drafts', postsController.deleteDrafts);
router.get('/scheduled', postsController.getScheduledPosts);
router.put('/scheduled/:id', uploadMiddleware.array('files'), postsController.updateScheduledPost); // Full update
router.patch('/scheduled/:id/schedule', postsController.updatePostSchedule); // Only reschedule
router.delete('/scheduled/:id', postsController.deletePost);
router.post('/', uploadMiddleware.array('files'), validatePublishRules, postsController.createPost);
router.get('/', postsController.getPosts);
router.post('/bulk/approval', postsController.bulkUpdateApproval);
router.post('/bulk/retry', postsController.bulkRetry);

router.get('/:id', postsController.getPostById);
router.get('/:id/first-comment', postsController.getPostFirstComment);
router.get('/:id/engagement', postsController.getPostEngagement);
router.post('/:id/publish-now', postsController.publishNow);
router.post('/:id/duplicate', postsController.duplicate);
router.patch('/:id/schedule', postsController.updatePostSchedule);
router.patch('/:id', postsController.updatePostStatus); // Handle status updates (pause/resume/draft)
router.delete('/:id', postsController.deletePost);
router.post('/sync-stories', postsController.syncStories);

export default router;
