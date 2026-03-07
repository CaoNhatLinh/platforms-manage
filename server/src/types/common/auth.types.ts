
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
  id?: string;
}

export interface FileUploadRequest extends AuthenticatedRequest {
  file?: Express.Multer.File;
  files?: Express.Multer.File[];
}

export interface UserSession {
  uid: string;
  email?: string;
  accessToken?: string;
}
