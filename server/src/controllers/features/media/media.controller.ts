import { Request, Response } from 'express';
import { metaService } from '../../../services/platforms/meta';
import { HTTP_STATUS, ERROR_MESSAGES } from '../../../constants';
import { BaseController } from '../../base.controller';
import { UploadPhotoRequestDTO, InitVideoUploadRequestDTO, FinishVideoUploadRequestDTO } from '../../../types/dtos/request.dto';

class MediaController extends BaseController {
    /**
     * Upload photo
     */
    public uploadPhoto = async (req: Request, res: Response): Promise<void> => {
        try {
            const { pageId } = req.params;
            const { url, caption, pageAccessToken } = req.body as UploadPhotoRequestDTO;
            const file = req.file;

            if (!url && !file) {
                this.sendBadRequest(res, ERROR_MESSAGES.IMAGE_URL_OR_FILE_REQUIRED);
                return;
            }

            if (!pageAccessToken) {
                this.sendBadRequest(res, ERROR_MESSAGES.PAGE_ACCESS_TOKEN_REQUIRED);
                return;
            }

            const result = await metaService.facebook.uploadPhoto(pageId, file, url, caption, pageAccessToken);
            this.sendSuccess(res, { id: result.id, post_id: result.post_id, message: "Photo uploaded successfully" });
        } catch (error: any) {
            this.sendError(res, error);
        }
    };

    /**
     * Initialize video upload
     */
    public initVideoUpload = async (req: Request, res: Response): Promise<void> => {
        try {
            const { pageId } = req.params;
            const { fileName, fileSize, title, description, pageAccessToken } = req.body as InitVideoUploadRequestDTO;

            if (!fileSize || !pageAccessToken) {
                this.sendBadRequest(res, ERROR_MESSAGES.FILE_SIZE_AND_PAGE_ACCESS_TOKEN_REQUIRED);
                return;
            }

            const result = await metaService.facebook.initVideoUpload(pageId, fileName, fileSize, title, description, pageAccessToken);
            this.sendSuccess(res, { ...result, message: "Upload session initialized" });
        } catch (error: any) {
            this.sendError(res, error);
        }
    };

    /**
     * Upload video chunk
     */
    public uploadVideoChunk = async (req: Request, res: Response): Promise<void> => {
        try {
            const { uploadSessionId, chunkIndex, pageAccessToken, pageId } = req.body;
            const chunk = req.file;

            if (!uploadSessionId || !chunk || !pageAccessToken || !pageId) {
                this.sendBadRequest(res, ERROR_MESSAGES.UPLOAD_SESSION_ID_AND_PAGE_ACCESS_TOKEN_REQUIRED + " and Page ID");
                return;
            }

            const result = await metaService.facebook.uploadVideoChunk(pageId, uploadSessionId, chunk, pageAccessToken);
            this.sendSuccess(res, { ...result, message: "Chunk uploaded successfully" });
        } catch (error: any) {
            this.sendError(res, error);
        }
    };

    /**
     * Finish video upload
     */
    public finishVideoUpload = async (req: Request, res: Response): Promise<void> => {
        try {
            const { pageId } = req.params;
            const { uploadSessionId, pageAccessToken, pageId: bodyPageId } = req.body as FinishVideoUploadRequestDTO;
            const finalPageId = pageId || bodyPageId;

            if (!uploadSessionId || !pageAccessToken || !finalPageId) {
                this.sendBadRequest(res, ERROR_MESSAGES.UPLOAD_SESSION_ID_AND_PAGE_ACCESS_TOKEN_REQUIRED);
                return;
            }

            const result = await metaService.facebook.finishVideoUpload(finalPageId, uploadSessionId, pageAccessToken);
            this.sendSuccess(res, { ...result, message: "Video uploaded and published successfully" });
        } catch (error: any) {
            this.sendError(res, error);
        }
    };
}

export const mediaController = new MediaController();
