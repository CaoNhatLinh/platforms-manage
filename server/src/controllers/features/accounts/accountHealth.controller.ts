
import { Response } from 'express';

import { AccountHealthUseCase } from '../../../application/use-cases/accounts/AccountHealthUseCase';
import { AuthenticatedRequest } from '../../../types';
import { BaseController } from '../../base.controller';

export class AccountHealthController extends BaseController {
  private healthUseCase?: AccountHealthUseCase;
  setUseCase(useCase: AccountHealthUseCase): void {
    this.healthUseCase = useCase;
  }
  public checkAllAccountsHealth = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.healthUseCase) {
        this.sendError(res, new Error('Health use case not initialized'));
        return;
      }

      const summary = await this.healthUseCase.checkAllAccounts(userId);
      this.sendSuccess(res, summary);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public checkAccountHealth = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { accountId } = req.params as { accountId: string };
      if (!accountId) {
        this.sendBadRequest(res, 'Account ID is required');
        return;
      }

      if (!this.healthUseCase) {
        this.sendError(res, new Error('Health use case not initialized'));
        return;
      }

      const result = await this.healthUseCase.checkAccountHealth(userId, accountId);
      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public refreshAccountToken = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { accountId } = req.params as { accountId: string };
      if (!accountId) {
        this.sendBadRequest(res, 'Account ID is required');
        return;
      }

      if (!this.healthUseCase) {
        this.sendError(res, new Error('Health use case not initialized'));
        return;
      }

      const result = await this.healthUseCase.refreshAccountToken(userId, accountId);

      if (result.success) {
        this.sendSuccess(res, { refreshed: true });
      } else {
        this.sendBadRequest(res, result.error || 'Failed to refresh token');
      }
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public validateForPublishing = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { accountIds } = req.body;
      if (!accountIds || !Array.isArray(accountIds)) {
        this.sendBadRequest(res, 'accountIds array is required');
        return;
      }

      if (!this.healthUseCase) {
        this.sendError(res, new Error('Health use case not initialized'));
        return;
      }

      const result = await this.healthUseCase.validateAccountsForPublishing(userId, accountIds);

      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
}

export const accountHealthController = new AccountHealthController();
