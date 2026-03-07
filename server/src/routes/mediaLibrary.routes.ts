
import { Router } from 'express';

import { container } from '../infrastructure/di/container';
import { verifyToken } from '../middlewares/auth.middleware';
import { uploadMiddleware } from '../middlewares/upload.middleware';

const router = Router();
router.use(verifyToken);
router.get('/assets', container.mediaLibraryController.listAssets);
router.get('/assets/:assetId', container.mediaLibraryController.getAsset);
router.post(
  '/assets',
  uploadMiddleware.single('file'),
  container.mediaLibraryController.createAsset
);
router.patch('/assets/:assetId', container.mediaLibraryController.updateAsset);
router.post('/assets/:assetId/archive', container.mediaLibraryController.archiveAsset);
router.post('/assets/:assetId/restore', container.mediaLibraryController.restoreAsset);
router.delete('/assets/:assetId', container.mediaLibraryController.deleteAsset);
router.post('/assets/:assetId/usage', container.mediaLibraryController.recordUsage);
router.post('/assets/batch/move', container.mediaLibraryController.batchMoveAssets);
router.post('/assets/:assetId/move', container.mediaLibraryController.moveAsset);
router.get('/folders', container.mediaLibraryController.listFolders);
router.get('/folders/tree', container.mediaLibraryController.getFolderTree);
router.post('/folders', container.mediaLibraryController.createFolder);
router.put('/folders/:folderId', container.mediaLibraryController.updateFolder);
router.delete('/folders/:folderId', container.mediaLibraryController.deleteFolder);
router.patch('/folders/:folderId/move', container.mediaLibraryController.moveFolder);
router.get('/tags', container.mediaLibraryController.getTags);
router.get('/tags/search', container.mediaLibraryController.searchTags);
router.post('/tags', container.mediaLibraryController.createTag);
router.put('/tags/:tagId', container.mediaLibraryController.updateTag);
router.delete('/tags/:tagId', container.mediaLibraryController.deleteTag);

export default router;
