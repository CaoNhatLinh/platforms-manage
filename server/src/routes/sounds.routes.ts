import { Router } from 'express';
import { soundsController } from '../controllers/features/music/sounds.controller';

const router = Router();

router.get('/search', soundsController.search);

export default router;
