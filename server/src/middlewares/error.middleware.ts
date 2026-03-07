
import { Request, Response, NextFunction } from 'express';

import { DomainError, ErrorCode } from '../domain/errors/DomainError';
import { isAppError } from '../errors';
import { createLogger } from '../utils/logger';

const logger = createLogger('ErrorMiddleware');
const HTTP_STATUS = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500,
} as const;
const ERROR_CODE_TO_STATUS: Record<ErrorCode, number> = {
  [ErrorCode.VALIDATION_FAILED]: HTTP_STATUS.BAD_REQUEST,
  [ErrorCode.CONTENT_TOO_LONG]: HTTP_STATUS.BAD_REQUEST,
  [ErrorCode.MEDIA_REQUIRED]: HTTP_STATUS.BAD_REQUEST,
  [ErrorCode.MEDIA_NOT_SUPPORTED]: HTTP_STATUS.BAD_REQUEST,
  [ErrorCode.MIXED_MEDIA_NOT_ALLOWED]: HTTP_STATUS.BAD_REQUEST,
  [ErrorCode.TOKEN_EXPIRED]: HTTP_STATUS.UNAUTHORIZED,
  [ErrorCode.TOKEN_INVALID]: HTTP_STATUS.UNAUTHORIZED,
  [ErrorCode.UNAUTHORIZED]: HTTP_STATUS.UNAUTHORIZED,
  [ErrorCode.PERMISSION_DENIED]: HTTP_STATUS.FORBIDDEN,
  [ErrorCode.FORBIDDEN]: HTTP_STATUS.FORBIDDEN,
  [ErrorCode.NOT_FOUND]: HTTP_STATUS.NOT_FOUND,
  [ErrorCode.RATE_LIMITED]: 429,
  [ErrorCode.PLATFORM_UNAVAILABLE]: 503,
  [ErrorCode.PLATFORM_ERROR]: HTTP_STATUS.INTERNAL_SERVER_ERROR,
  [ErrorCode.TIMEOUT]: 504,
  [ErrorCode.PUBLISHING_FAILED]: HTTP_STATUS.INTERNAL_SERVER_ERROR,
  [ErrorCode.SCHEDULING_FAILED]: HTTP_STATUS.INTERNAL_SERVER_ERROR,
  [ErrorCode.INTERNAL_ERROR]: HTTP_STATUS.INTERNAL_SERVER_ERROR,
  [ErrorCode.OPERATION_NOT_SUPPORTED]: 501,
};
interface RequestWithContext extends Request {
  id?: string;
  user?: {
    uid?: string;
  };
}

const isRequestWithContext = (req: Request): req is RequestWithContext => {
  return 'id' in req || 'user' in req;
};

const getRequestContext = (req: Request): { requestId: string; userId: string } => {
  const requestId =
    isRequestWithContext(req) && req.id !== null && req.id !== undefined && req.id.trim() !== ''
      ? req.id
      : 'unknown';
  const userId =
    isRequestWithContext(req) &&
    req.user?.uid !== null &&
    req.user?.uid !== undefined &&
    req.user.uid.trim() !== ''
      ? req.user.uid
      : 'unknown';
  return { requestId, userId };
};

const handleDomainError = (err: DomainError, req: Request, res: Response): void => {
  const statusCode = ERROR_CODE_TO_STATUS[err.code] || HTTP_STATUS.INTERNAL_SERVER_ERROR;
  const { requestId, userId } = getRequestContext(req);

  if (statusCode >= 500) {
    logger.error(
      'Request failed - Domain error',
      {
        requestId,
        businessId: userId,
        platform: err.context.platform,
        action: err.context.action,
        internalErrorCode: err.code,
      },
      err
    );
  }

  res.status(statusCode).json({
    success: false,
    message: err.safeMessage,
    code: err.code,
    isRecoverable: err.isRecoverable,
  });
};

const handleAppError = (
  err: { statusCode: number; message: string; code?: string },
  res: Response
): void => {
  res.status(err.statusCode).json({
    success: false,
    message: err.message,
    code: err.code,
  });
};

const determineStatusFromMessage = (message: string): number => {
  if (message.includes('not found')) {
    return HTTP_STATUS.NOT_FOUND;
  }
  if (message.includes('unauthorized')) {
    return HTTP_STATUS.UNAUTHORIZED;
  }
  if (message.includes('forbidden')) {
    return HTTP_STATUS.FORBIDDEN;
  }
  return HTTP_STATUS.INTERNAL_SERVER_ERROR;
};

const handleUnknownError = (err: unknown, req: Request, res: Response): void => {
  const error = err as Error;
  const message =
    error?.message !== null && error?.message !== undefined
      ? error.message
      : 'Internal Server Error';
  const statusCode = determineStatusFromMessage(message);
  const { requestId, userId } = getRequestContext(req);
  logger.error(
    'Request failed - Unexpected error',
    {
      requestId,
      businessId: userId,
      platform: 'api',
      action: `${req.method} ${req.path}`,
      internalErrorCode: 'INTERNAL_ERROR',
    },
    error
  );

  res.status(statusCode).json({
    success: false,
    message: process.env.NODE_ENV === 'development' ? message : 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? error?.stack : undefined,
  });
};

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof DomainError) {
    handleDomainError(err, req, res);
    return;
  }

  if (isAppError(err)) {
    handleAppError(err, res);
    return;
  }

  handleUnknownError(err, req, res);
};
