/**
 * Auth Types
 * Types for authentication and authorization
 */

import { Request } from 'express';
import { DecodedIdToken } from 'firebase-admin/auth';

declare global {
    namespace Express {
        interface User extends DecodedIdToken {
            accessToken?: string;
        }
    }
}

export interface AuthenticatedRequest extends Request {
    user?: Express.User;
}

export interface UserSession {
    uid: string;
    email?: string;
    accessToken?: string;
}
