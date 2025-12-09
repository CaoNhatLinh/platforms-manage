import { Response, NextFunction } from 'express';
import { auth } from '../config/firebase.config';
import { AuthenticatedRequest } from '../types';
import { ERROR_MESSAGES, HTTP_STATUS } from '../constants';

export const verifyToken = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: ERROR_MESSAGES.NO_TOKEN_PROVIDED
      });
    }

    const token = authHeader.split(' ')[1];
    const decodedToken = await auth.verifyIdToken(token);

    if (process.env.NODE_ENV !== 'production') {
      console.log('🔐 Auth Middleware - User Authenticated:');
      console.log(`   ├─ UID: ${decodedToken.uid}`);
      console.log(`   ├─ Email: ${decodedToken.email || 'N/A'}`);
      console.log(`   ├─ Token (first 20 chars): ${token.substring(0, 20)}...`);
      console.log(`   └─ Timestamp: ${new Date().toISOString()}`);
    }

    req.user = decodedToken;
    const fbToken = req.headers['x-fb-access-token'] as string;
    if (fbToken) {
      req.user.accessToken = fbToken;
    }

    next();
  } catch (error) {
    console.error('Auth Error:', error);
    return res.status(HTTP_STATUS.UNAUTHORIZED).json({
      success: false,
      message: ERROR_MESSAGES.INVALID_TOKEN
    });
  }
};
