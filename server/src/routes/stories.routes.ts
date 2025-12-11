import { Router } from 'express';
import { storiesController } from '../controllers/features/stories/stories.controller';
import { verifyToken } from '../middlewares/auth.middleware';

const router = Router();

router.use(verifyToken);

// GET /api/stories - Get stories from platform (PUBLISHED + ARCHIVED)
router.get('/', storiesController.getStories);

// POST /api/stories - Publish new stories
router.post('/', storiesController.publishStories);



router.get('/scheduled', storiesController.getScheduledStories);

router.patch('/:id/schedule', storiesController.updateStorySchedule);

router.delete('/scheduled/:id', storiesController.deleteScheduledStory);

export default router;