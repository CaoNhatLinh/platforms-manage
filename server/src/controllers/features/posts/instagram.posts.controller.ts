import { Request, Response } from 'express';
import { metaService } from '../../../services/platforms/meta';
import { HTTP_STATUS, ERROR_MESSAGES } from '../../../constants';
import { BaseController } from '../../base.controller';
import { PublishInstagramRequestDTO } from '../../../types/dtos/request.dto';

class InstagramPostsController extends BaseController {
    /**
     * Publish to Instagram
     */
    public publishToInstagram = async (req: Request, res: Response): Promise<void> => {
        try {
            const { pageId, imageUrl, videoUrl, mediaType, caption, pageAccessToken } = req.body as PublishInstagramRequestDTO;

            if (!pageId || !pageAccessToken) {
                this.sendBadRequest(res, ERROR_MESSAGES.PAGE_ID_AND_PAGE_ACCESS_TOKEN_REQUIRED);
                return;
            }

            if (!imageUrl && !videoUrl) {
                this.sendBadRequest(res, ERROR_MESSAGES.EITHER_IMAGE_OR_VIDEO_URL_REQUIRED);
                return;
            }

            const result = await metaService.instagram.publishToInstagram(
                pageId,
                imageUrl,
                videoUrl,
                mediaType as any,
                caption || '',
                pageAccessToken
            );
            if (!result) {
                throw new Error("Failed to publish to Instagram (No response)");
            }
            this.sendSuccess(res, { id: result.id, message: "Published to Instagram successfully" });
        } catch (error: any) {
            this.sendError(res, error);
        }
    };
}

export const instagramPostsController = new InstagramPostsController();
