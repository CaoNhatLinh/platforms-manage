
import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.middleware';
import { requireAuth } from '../middlewares/requireAuth.middleware';
import { uploadMiddleware } from '../middlewares/upload.middleware';
import { container } from '../infrastructure/di/container';

const router = Router();

router.use(verifyToken);
router.use(requireAuth);
const getController = () => container.approvalController;
const getEnhancedController = () => container.approvalEnhancedController;
router.post('/submit', (req, res) => getController().submitForApproval(req as any, res));
router.post('/review', (req, res) => getController().reviewPost(req as any, res));
router.post('/resubmit', (req, res) => getController().resubmitRevision(req as any, res));
router.get('/pending', (req, res) => getController().getPendingPosts(req as any, res));
router.get('/participants', (req, res) => getController().getParticipants(req as any, res));
router.post('/reactions', (req, res) => getEnhancedController().toggleReaction(req as any, res));
router.get('/reactions/:commentId', (req, res) => getEnhancedController().getReactions(req as any, res));
router.get('/templates', (req, res) => getEnhancedController().getTemplates(req as any, res));
router.post('/templates', (req, res) => getEnhancedController().createTemplate(req as any, res));
router.delete('/templates/:templateId', (req, res) => getEnhancedController().deleteTemplate(req as any, res));
router.post('/read-receipts', (req, res) => getEnhancedController().markAsRead(req as any, res));
router.get('/read-receipts/unread', (req, res) => getEnhancedController().getUnreadCounts(req as any, res));
router.post('/deadlines/:postId', (req, res) => getEnhancedController().setDeadline(req as any, res));
router.get('/deadlines/:postId', (req, res) => getEnhancedController().getDeadline(req as any, res));
router.delete('/deadlines/:postId', (req, res) => getEnhancedController().removeDeadline(req as any, res));
router.get('/versions/:postId', (req, res) => getEnhancedController().getVersions(req as any, res));
router.get('/metrics/dashboard', (req, res) => getEnhancedController().getDashboard(req as any, res));
router.get('/metrics/team', (req, res) => getEnhancedController().getTeamPerformance(req as any, res));
router.get('/metrics/bottlenecks', (req, res) => getEnhancedController().getBottlenecks(req as any, res));
router.post('/bulk', (req, res) => getEnhancedController().bulkAction(req as any, res));
router.patch('/comments/:commentId', (req, res) => getController().editComment(req as any, res));
router.delete('/comments/:commentId', (req, res) => getController().deleteComment(req as any, res));
router.post('/:postId/comments', uploadMiddleware.single('file'), (req, res) => getController().addComment(req as any, res));
router.get('/:postId/comments', (req, res) => getController().getComments(req as any, res));

export default router;
