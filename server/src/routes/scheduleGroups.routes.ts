
import { Router } from 'express';

import { scheduleGroupsController } from '../controllers/features/schedule-groups/scheduleGroups.controller';
import { verifyToken } from '../middlewares/auth.middleware';
import { requireAuth } from '../middlewares/requireAuth.middleware';

const router = Router();
router.use(verifyToken);
router.use(requireAuth);
router.post('/', scheduleGroupsController.createGroup);
router.get('/', scheduleGroupsController.getGroups);
router.get('/:groupId', scheduleGroupsController.getGroup);
router.patch('/:groupId', scheduleGroupsController.updateGroup);
router.delete('/:groupId', scheduleGroupsController.deleteGroup);
router.post('/:groupId/pause', scheduleGroupsController.pauseGroup);
router.post('/:groupId/resume', scheduleGroupsController.resumeGroup);
router.post('/:groupId/accounts', scheduleGroupsController.addAccount);
router.delete('/:groupId/accounts/:accountId', scheduleGroupsController.removeAccount);
router.post('/:groupId/resolve-conflict', scheduleGroupsController.resolveConflict);

export default router;
