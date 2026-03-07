
import { Response } from 'express';

import { AuthenticatedRequest } from '../../../types';
import { BaseController } from '../../base.controller';

interface IUserUseCase {
  getProfile(userId: string): Promise<UserProfile>;
  updateProfile(userId: string, data: UpdateProfileData): Promise<void>;
  getStats(userId: string): Promise<UserStats>;
  deleteAccount(userId: string): Promise<void>;
}

interface UserProfile {
  id: string;
  email?: string;
  displayName?: string;
  photoUrl?: string;
}

interface UpdateProfileData {
  displayName?: string;
  photoUrl?: string;
}

interface UserStats {
  totalAccounts: number;
  totalPosts: number;
  accountsByPlatform: Record<string, number>;
}

export class UserController extends BaseController {
  private useCase?: IUserUseCase;

  setUseCase(useCase: IUserUseCase): void {
    this.useCase = useCase;
  }

  public getProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { id: userId, profile: {} });
        return;
      }

      const profile = await this.useCase.getProfile(userId);
      this.sendSuccess(res, profile);
    } catch (error) {
      this.sendError(res, error);
    }
  };

  public updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { displayName, photoUrl } = req.body;

      if (!this.useCase) {
        this.sendSuccess(res, { updated: true });
        return;
      }

      await this.useCase.updateProfile(userId, { displayName, photoUrl });
      this.sendSuccess(res, { updated: true });
    } catch (error) {
      this.sendError(res, error);
    }
  };

  public getStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { totalAccounts: 0, totalPosts: 0, accountsByPlatform: {} });
        return;
      }

      const stats = await this.useCase.getStats(userId);
      this.sendSuccess(res, stats);
    } catch (error) {
      this.sendError(res, error);
    }
  };

  public deleteAccount = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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

      await this.useCase.deleteAccount(userId);
      this.sendSuccess(res, { deleted: true });
    } catch (error) {
      this.sendError(res, error);
    }
  };
}

export const userController = new UserController();
