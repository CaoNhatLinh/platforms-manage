
import { Response } from 'express';

import { HTTP_STATUS, ERROR_MESSAGES } from '../constants';
import { isAppError, AppError } from '../errors';
import { AuthenticatedRequest } from '../types';
import { createLogger } from '../utils/logger';
const logger = createLogger('BaseController');

const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  DEFAULT_MAX_LIMIT: 100,
  MAX_PAGE: 10_000,
} as const;

const POSITIVE_INTEGER_REGEX = /^[1-9]\d*$/;

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  code?: string;
  meta?: Record<string, unknown>;
}

export abstract class BaseController {
  protected sendSuccess<T>(
    res: Response,
    data: T,
    message?: string,
    statusCode: number = HTTP_STATUS.OK
  ): void {
    const response: ApiResponse<T> = {
      success: true,
      data,
      message,
    };
    res.status(statusCode).json(response);
  }

  protected sendPaginated<T>(
    res: Response,
    data: T[],
    meta: { page: number; limit: number; total: number; totalPages?: number }
  ): void {
    const response: ApiResponse<T[]> = {
      success: true,
      data,
      meta: {
        ...meta,
        totalPages: meta.totalPages ?? Math.ceil(meta.total / meta.limit),
        hasMore: meta.page * meta.limit < meta.total,
        timestamp: new Date().toISOString(),
      },
    };
    res.status(HTTP_STATUS.OK).json(response);
  }

  protected sendError(res: Response, error: Error | AppError | unknown, statusCode?: number): void {
    const err = error as Error;
    logger.error(
      'Controller error',
      {
        requestId: (res.req as any)?.id || 'unknown',
        businessId: (res.req as any)?.user?.uid || 'unknown',
        platform: 'api',
        action: 'sendError',
        metadata: {
          errorMessage: err?.message || 'Unknown error',
          errorName: err?.name,
        },
      },
      err
    );

    if (isAppError(error)) {
      const response: ApiResponse<null> = {
        success: false,
        data: null,
        message: error.message,
        code: error.code,
      };
      res.status(error.statusCode).json(response);
      return;
    }
    let finalStatusCode = statusCode ?? HTTP_STATUS.INTERNAL_SERVER_ERROR;
    const message = err?.message || ERROR_MESSAGES.INTERNAL_SERVER_ERROR;

    if (message === ERROR_MESSAGES.UNAUTHORIZED) {
      finalStatusCode = HTTP_STATUS.UNAUTHORIZED;
    } else if (message === ERROR_MESSAGES.VALIDATION_ERROR) {
      finalStatusCode = HTTP_STATUS.BAD_REQUEST;
    } else if (message.includes('not found')) {
      finalStatusCode = HTTP_STATUS.NOT_FOUND;
    }

    const response: ApiResponse<null> = {
      success: false,
      data: null,
      message,
    };

    res.status(finalStatusCode).json(response);
  }
  protected sendCreated<T>(res: Response, data: T, message = 'Created successfully'): void {
    this.sendSuccess(res, data, message, HTTP_STATUS.CREATED);
  }
  protected sendBadRequest(res: Response, message: string, code?: string): void {
    const response: ApiResponse<null> = {
      success: false,
      data: null,
      message,
      code: code ?? 'BAD_REQUEST',
    };
    res.status(HTTP_STATUS.BAD_REQUEST).json(response);
  }
  protected sendNotFound(res: Response, message = 'Resource not found'): void {
    const response: ApiResponse<null> = {
      success: false,
      data: null,
      message,
      code: 'NOT_FOUND',
    };
    res.status(HTTP_STATUS.NOT_FOUND).json(response);
  }
  protected sendUnauthorized(res: Response, message: string = ERROR_MESSAGES.UNAUTHORIZED): void {
    const response: ApiResponse<null> = {
      success: false,
      data: null,
      message,
      code: 'UNAUTHORIZED',
    };
    res.status(HTTP_STATUS.UNAUTHORIZED).json(response);
  }
  protected sendForbidden(res: Response, message = 'Access denied'): void {
    const response: ApiResponse<null> = {
      success: false,
      data: null,
      message,
      code: 'FORBIDDEN',
    };
    res.status(HTTP_STATUS.FORBIDDEN).json(response);
  }
  protected sendConflict(res: Response, message: string): void {
    const response: ApiResponse<null> = {
      success: false,
      data: null,
      message,
      code: 'CONFLICT',
    };
    res.status(HTTP_STATUS.CONFLICT).json(response);
  }
  protected async withAuth(
    req: AuthenticatedRequest,
    res: Response,
    handler: (userId: string) => Promise<void>
  ): Promise<void> {
    try {
      const userId = req.user?.uid;
      if (!userId || typeof userId !== 'string' || userId.trim().length === 0) {
        logger.warn('Unauthorized access attempt', {
          requestId: (req as any).id ?? 'unknown',
          businessId: 'anonymous',
          platform: 'api',
          action: 'withAuth',
          metadata: { ip: req.ip, userAgent: req.get?.('User-Agent') ?? 'unknown' },
        });
        this.sendUnauthorized(res);
        return;
      }
      await handler(userId);
    } catch (error) {
      this.sendError(res, error instanceof Error ? error : new Error(String(error)));
    }
  }
  protected parsePagination(
    req: AuthenticatedRequest,
    defaults: { page?: number; limit?: number; maxLimit?: number } = {}
  ): { page: number; limit: number; offset: number } {
    const {
      page: defaultPage = PAGINATION.DEFAULT_PAGE,
      limit: defaultLimit = PAGINATION.DEFAULT_LIMIT,
      maxLimit = PAGINATION.DEFAULT_MAX_LIMIT,
    } = defaults;

    const rawPage = req.query.page;
    const rawLimit = req.query.limit;

    const parsedPage =
      typeof rawPage === 'string' && POSITIVE_INTEGER_REGEX.test(rawPage)
        ? parseInt(rawPage, 10)
        : NaN;

    const parsedLimit =
      typeof rawLimit === 'string' && POSITIVE_INTEGER_REGEX.test(rawLimit)
        ? parseInt(rawLimit, 10)
        : NaN;

    const page = Math.min(
      Number.isNaN(parsedPage) ? defaultPage : parsedPage,
      PAGINATION.MAX_PAGE
    );
    const limit = Math.min(
      Number.isNaN(parsedLimit) ? defaultLimit : parsedLimit,
      maxLimit
    );
    const offset = (page - 1) * limit;
    return { page, limit, offset };
  }
} 
