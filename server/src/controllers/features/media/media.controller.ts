
import { Response } from 'express';

import { AuthenticatedRequest, FileUploadRequest } from '../../../types';
import { BaseController } from '../../base.controller';

interface IMediaUseCase {
  upload(userId: string, file: UploadedFile): Promise<UploadResult>;
  getMedia(userId: string, mediaId: string): Promise<MediaInfo | null>;
  deleteMedia(userId: string, mediaId: string): Promise<void>;
}

interface UploadedFile {
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
}

interface UploadResult {
  mediaId: string;
  url: string;
  type: 'image' | 'video';
}

interface MediaInfo {
  id: string;
  url: string;
  type: string;
  size: number;
  createdAt: Date;
}

export class MediaController extends BaseController {
  private useCase?: IMediaUseCase;

  setUseCase(useCase: IMediaUseCase): void {
    this.useCase = useCase;
  }
  public upload = async (req: FileUploadRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const files = (req as any).files || (req.file ? [req.file] : []);
      if (!files || files.length === 0) {
        this.sendBadRequest(res, 'No file uploaded');
        return;
      }

      if (!this.useCase) {
        const results = files.map((file: any) => ({
          mediaId: file.filename,
          url: `/uploads/${file.filename}`,
          type: file.mimetype.startsWith('video') ? 'video' : 'image',
          filename: file.filename,
          originalName: file.originalname,
          mimeType: file.mimetype,
          size: file.size,
        }));
        this.sendCreated(res, { mediaUrls: results });
        return;
      }
      const uploadPromises = files.map((file: any) =>
        this.useCase!.upload(userId, {
          filename: file.filename,
          originalName: file.originalname,
          mimeType: file.mimetype,
          size: file.size,
          path: file.path,
        })
      );

      const results = await Promise.all(uploadPromises);
      this.sendCreated(res, { mediaUrls: results });
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getMedia = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendNotFound(res, 'Media not found');
        return;
      }

      const media = await this.useCase.getMedia(userId, req.params.id as string);
      if (!media) {
        this.sendNotFound(res, 'Media not found');
        return;
      }
      this.sendSuccess(res, media);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public deleteMedia = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { deleted: true });
        return;
      }

      await this.useCase.deleteMedia(userId, req.params.id as string);
      this.sendSuccess(res, { deleted: true });
    } catch (error) {
      this.sendError(res, error);
    }
  };
}

export const mediaController = new MediaController();
