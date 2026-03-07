
import { Response, NextFunction, Request } from 'express';

import { HTTP_STATUS } from '../../../constants';
import { AuthenticatedRequest } from '../../../types';
import { BaseController } from '../../base.controller';

interface IAuthUseCase {
  verifyToken(token: string): Promise<TokenPayload | null>;
  refreshToken(refreshToken: string, requestId: string): Promise<TokenPair>;
  revokeToken(userId: string): Promise<void>;
}

interface TokenPayload {
  uid: string;
  email?: string;
}

interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export class AuthController extends BaseController {
  private useCase?: IAuthUseCase;

  setUseCase(useCase: IAuthUseCase): void {
    this.useCase = useCase;
  }
  public verifyToken = async (req: Request, res: Response): Promise<void> => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) {
        this.sendUnauthorized(res, 'No token provided');
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { valid: true });
        return;
      }

      const payload = await this.useCase.verifyToken(token);
      if (!payload) {
        this.sendUnauthorized(res, 'Invalid token');
        return;
      }
      this.sendSuccess(res, { valid: true, uid: payload.uid });
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public refreshToken = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        this.sendBadRequest(res, 'Refresh token required');
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { refreshed: true });
        return;
      }

      const tokens = await this.useCase.refreshToken(refreshToken, req.id || 'unknown');
      this.sendSuccess(res, tokens);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public logout = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { loggedOut: true });
        return;
      }

      await this.useCase.revokeToken(userId);
      this.sendSuccess(res, { loggedOut: true });
    } catch (error) {
      this.sendError(res, error);
    }
  };
}

export const authController = new AuthController();
export const verifyAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  if (req.user?.uid) {
    next();
  } else {
    res.status(HTTP_STATUS.UNAUTHORIZED).json({
      success: false,
      message: 'Unauthorized',
      code: 'AUTH_REQUIRED',
    });
  }
};
