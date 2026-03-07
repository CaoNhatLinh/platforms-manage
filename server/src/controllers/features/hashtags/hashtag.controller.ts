
import { Response } from 'express';

import { IHashtagUseCase } from '../../../application/use-cases/hashtags/HashtagUseCase';
import { AuthenticatedRequest } from '../../../types';
import { BaseController } from '../../base.controller';

export class HashtagController extends BaseController {
  private useCase?: IHashtagUseCase;

  setUseCase(useCase: IHashtagUseCase): void {
    this.useCase = useCase;
  }
  public getGroups = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { groups: [] });
        return;
      }

      const platform = req.query.platform as string | undefined;
      const page = req.query.page ? parseInt(req.query.page as string, 10) : undefined;
      const pageSize = req.query.pageSize ? parseInt(req.query.pageSize as string, 10) : undefined;

      const result = await this.useCase.getGroups({
        userId,
        platform,
        page,
        pageSize,
      });
      if (result.pagination) {
        this.sendPaginated(res, result.data, result.pagination);
      } else {
        this.sendSuccess(res, { groups: result.data });
      }
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public createGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { name, tags, platform } = req.body;

      if (!name || !tags || !Array.isArray(tags)) {
        this.sendBadRequest(res, 'Name and tags array are required');
        return;
      }

      if (!this.useCase) {
        this.sendError(res, new Error('UseCase not available'));
        return;
      }

      const group = await this.useCase.createGroup(userId, {
        name,
        tags,
        platform: platform || null,
      });

      this.sendCreated(res, { group });
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public updateGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { id } = req.params as { id: string };
      const { name, tags, platform } = req.body;

      if (!this.useCase) {
        this.sendError(res, new Error('UseCase not available'));
        return;
      }

      await this.useCase.updateGroup(userId, id, { name, tags, platform });

      this.sendSuccess(res, { message: 'Updated successfully' });
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public deleteGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { id } = req.params as { id: string };

      if (!this.useCase) {
        this.sendError(res, new Error('UseCase not available'));
        return;
      }

      await this.useCase.deleteGroup(userId, id);

      this.sendSuccess(res, { message: 'Deleted successfully' });
    } catch (error) {
      this.sendError(res, error);
    }
  };
}
export const hashtagController = new HashtagController();
