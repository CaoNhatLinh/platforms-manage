import { Response } from 'express';
import { AuthenticatedRequest } from '../../types';
import { draftsRepository, DraftType } from '../../repositories/drafts.repository';
import { HTTP_STATUS, ERROR_MESSAGES } from '../../constants';

export const draftsController = {
    getDrafts: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            
            const type = req.query.type as DraftType | undefined;

            const drafts = await draftsRepository.getDrafts(userId, type);
            res.json({ success: true, data: drafts });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    createDraft: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const { type, content, mediaUrls, link, socialAccountIds, isReel, reelTitle, platformSpecific } = req.body;

            
            if (!type || !['post', 'reel', 'story'].includes(type)) {
                return res.status(HTTP_STATUS.BAD_REQUEST).json({
                    success: false,
                    message: 'Draft type is required (post, reel, or story)'
                });
            }

            const draft = await draftsRepository.createDraft({
                userId,
                type,
                content: content || '',
                mediaUrls: mediaUrls || [],
                link,
                socialAccountIds: socialAccountIds || [],
                isReel,
                reelTitle,
                platformSpecific
            });

            res.json({ success: true, data: draft, message: 'Draft created successfully' });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    updateDraft: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const { draftId } = req.params;
            const { content, mediaUrls, link, socialAccountIds, isReel, reelTitle, platformSpecific } = req.body;

            
            const existingDraft = await draftsRepository.getDraftById(draftId);
            if (!existingDraft || existingDraft.userId !== userId) {
                return res.status(HTTP_STATUS.NOT_FOUND).json({
                    success: false,
                    message: 'Draft not found'
                });
            }

            const updatedDraft = await draftsRepository.updateDraft(draftId, {
                content,
                mediaUrls,
                link,
                socialAccountIds,
                isReel,
                reelTitle,
                platformSpecific
            });

            res.json({ success: true, data: updatedDraft, message: 'Draft updated successfully' });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    },

    deleteDraft: async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.uid;
            if (!userId) {
                return res.status(HTTP_STATUS.UNAUTHORIZED).json({
                    success: false,
                    message: ERROR_MESSAGES.UNAUTHORIZED
                });
            }

            const { draftId } = req.params;

            
            const existingDraft = await draftsRepository.getDraftById(draftId);
            if (!existingDraft || existingDraft.userId !== userId) {
                return res.status(HTTP_STATUS.NOT_FOUND).json({
                    success: false,
                    message: 'Draft not found'
                });
            }

            await draftsRepository.deleteDraft(draftId);
            res.json({ success: true, message: 'Draft deleted successfully' });
        } catch (error: any) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: error.message
            });
        }
    }
};