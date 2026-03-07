import { Response, NextFunction } from 'express';

import { HTTP_STATUS, ERROR_MESSAGES } from '../constants';
import { AuthenticatedRequest } from '../types';

export const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  const userId = req.user?.uid;

  if (userId === undefined || userId === null || userId.trim() === '') {
    res.status(HTTP_STATUS.UNAUTHORIZED).json({
      success: false,
      message: ERROR_MESSAGES.UNAUTHORIZED,
    });
    return;
  }
  next();
};
