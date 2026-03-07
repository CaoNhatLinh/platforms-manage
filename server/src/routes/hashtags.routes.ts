import express from 'express';

import { hashtagController } from '../controllers/features/hashtags/hashtag.controller';
import { verifyToken } from '../middlewares/auth.middleware';

const router = express.Router();

router.use(verifyToken);

router.get('/', hashtagController.getGroups);
router.post('/', hashtagController.createGroup);
router.put('/:id', hashtagController.updateGroup);
router.delete('/:id', hashtagController.deleteGroup);

export default router;
