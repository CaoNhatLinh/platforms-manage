import { Response } from 'express';
import { HTTP_STATUS, ERROR_MESSAGES } from '../constants';
import { ApiResponse } from '../types/common';

export abstract class BaseController {

    protected sendSuccess<T>(res: Response, data: T, message?: string, statusCode: number = HTTP_STATUS.OK): void {
        const response: ApiResponse<T> = {
            success: true,
            data,
            message
        };
        res.status(statusCode).json(response);
    }

    protected sendError(res: Response, error: Error | any, statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR): void {
        console.error(`[Controller Error]: ${error.message}`, error);

        // Determine status code based on error type if possible
        let finalStatusCode = statusCode;
        let message = error.message || ERROR_MESSAGES.INTERNAL_SERVER_ERROR;

        if (error.message === ERROR_MESSAGES.UNAUTHORIZED) {
            finalStatusCode = HTTP_STATUS.UNAUTHORIZED;
        } else if (error.message === ERROR_MESSAGES.VALIDATION_ERROR) {
            finalStatusCode = HTTP_STATUS.BAD_REQUEST;
        }

        const response: ApiResponse<null> = {
            success: false,
            message,
            // Only include error details in non-production environments if needed
            // error: process.env.NODE_ENV === 'development' ? error : undefined 
        };

        res.status(finalStatusCode).json(response);
    }

    protected sendCreated<T>(res: Response, data: T, message: string = 'Created successfully'): void {
        this.sendSuccess(res, data, message, HTTP_STATUS.CREATED);
    }

    protected sendBadRequest(res: Response, message: string): void {
        const response: ApiResponse<null> = {
            success: false,
            message
        };
        res.status(HTTP_STATUS.BAD_REQUEST).json(response);
    }

    protected sendNotFound(res: Response, message: string = 'Resource not found'): void {
        const response: ApiResponse<null> = {
            success: false,
            message
        };
        res.status(HTTP_STATUS.NOT_FOUND).json(response);
    }

    protected sendUnauthorized(res: Response, message: string = ERROR_MESSAGES.UNAUTHORIZED): void {
        const response: ApiResponse<null> = {
            success: false,
            message
        };
        res.status(HTTP_STATUS.UNAUTHORIZED).json(response);
    }
}
