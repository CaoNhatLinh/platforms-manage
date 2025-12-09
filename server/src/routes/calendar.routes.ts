import { Router } from 'express';
import { calendarController } from '../controllers/calendar.controller';
import { verifyToken } from '../middlewares/auth.middleware';

const router = Router();

router.use(verifyToken);


router.get('/', calendarController.getCalendarEvents);

export default router;