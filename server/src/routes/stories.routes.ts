import { Router } from 'express';
import { storiesController } from '../controllers/stories.controller';
import { verifyToken } from '../middlewares/auth.middleware';

const router = Router();

router.use(verifyToken);



router.post('/', storiesController.publishStories);



router.get('/scheduled', storiesController.getScheduledStories);

router.patch('/:id/schedule', storiesController.updateStorySchedule);

router.delete('/scheduled/:id', storiesController.deleteScheduledStory);

export default router;