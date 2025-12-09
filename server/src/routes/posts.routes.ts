
import { Router } from 'express';
import { postsController } from '../controllers/posts/posts.controller';
import { draftsController } from '../controllers/posts/drafts.controller';
import { facebookPostsController } from '../controllers/posts/facebook.posts.controller';
import { scheduledPostsController } from '../controllers/posts/scheduledPosts.controller';
import { verifyToken } from '../middlewares/auth.middleware';
import { validatePublishRules } from '../middlewares/postValidation.middleware';
import { bulkReelsController } from '../controllers/posts/bulkReels.controller';
const router = Router();

router.use(verifyToken);

router.get('/drafts', draftsController.getDrafts);
router.post('/drafts', draftsController.createDraft);
router.put('/drafts/:draftId', draftsController.updateDraft);
router.delete('/drafts/:draftId', draftsController.deleteDraft);

router.get('/scheduled', scheduledPostsController.getScheduledPosts);
router.put('/scheduled/:id', scheduledPostsController.updateScheduledPost);
router.delete('/scheduled/:id', scheduledPostsController.deleteScheduledPost);

router.post('/bulk-reels', bulkReelsController.bulkImportReels);

router.post('/', validatePublishRules, postsController.createPost);
router.get('/', postsController.getPosts);
router.get('/:id', postsController.getPostById);
router.get('/:id/engagement', postsController.getPostEngagement);
router.get('/:id/comments', postsController.getPostComments);
router.patch('/:id/schedule', postsController.updatePostSchedule);
router.patch('/:id', facebookPostsController.updateFacebookPost);
router.delete('/:id', facebookPostsController.deleteFacebookPost);

export default router;


