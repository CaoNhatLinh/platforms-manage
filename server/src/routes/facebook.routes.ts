import { Router } from 'express';
import { facebookController } from '../controllers/facebook.controller';
import { verifyToken } from '../middlewares/auth.middleware';
import { upload } from '../middlewares/upload.middleware';

const router = Router();


router.use(verifyToken);


router.get('/pages', facebookController.getPages);



router.get('/pages/:pageId/posts', facebookController.getPosts);
router.post('/pages/:pageId/posts', facebookController.createPost);


router.get('/pages/:pageId/insights', facebookController.getInsights);


router.post('/pages/:pageId/photos', upload.single('file'), facebookController.uploadPhoto);


router.post('/pages/:pageId/videos/resumable/init', facebookController.initVideoUpload);
router.post('/pages/:pageId/videos/resumable/upload', upload.single('chunk'), facebookController.uploadVideoChunk);
router.post('/pages/:pageId/videos/resumable/finish', facebookController.finishVideoUpload);


router.post('/instagram/publish', facebookController.publishToInstagram);

export default router;