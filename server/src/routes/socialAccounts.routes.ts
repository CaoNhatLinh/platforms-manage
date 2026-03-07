import { Router } from 'express';

import { socialAccountsController } from '../controllers/features/accounts/accounts.controller';
import { verifyToken } from '../middlewares/auth.middleware';

const router = Router();

router.get('/auth/facebook', socialAccountsController.initiateFacebookAuth);
router.get('/auth/facebook/callback', socialAccountsController.handleFacebookCallback);
router.get('/auth/google', socialAccountsController.initiateGoogleAuth);
router.get('/auth/google/callback', socialAccountsController.handleGoogleCallback);
router.get('/auth/tiktok', socialAccountsController.initiateTikTokAuth);
router.get('/auth/tiktok/callback', socialAccountsController.handleTikTokCallback);

router.use(verifyToken);

router.get('/', socialAccountsController.getAccounts);
router.post('/refresh-avatars', socialAccountsController.refreshAvatars);

router.post('/connect/facebook', socialAccountsController.connectFacebook);

router.post('/connect/google', socialAccountsController.connectGoogle);

router.post('/connect/tiktok', socialAccountsController.connectTikTok);

router.delete('/:accountId', socialAccountsController.disconnectAccount);

router.post('/:accountId/refresh-google-token', socialAccountsController.refreshGoogleToken);
router.post('/:accountId/refresh-tiktok-token', socialAccountsController.refreshTikTokToken);

router.get('/health', socialAccountsController.checkAllAccountsHealth);
router.get('/:accountId/health', socialAccountsController.checkAccountHealth);
router.post('/:accountId/validate', socialAccountsController.validateAccount);

export default router;
