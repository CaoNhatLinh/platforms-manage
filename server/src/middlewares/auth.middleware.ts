import { Response, NextFunction } from 'express';

import { auth } from '../config/firebase.config';
import { ERROR_MESSAGES, HTTP_STATUS } from '../constants';
import { AuthenticatedRequest } from '../types';
const TEST_TOKEN = 'TEST_TOKEN_12345';
const TOKEN_EXPIRATION_HOURS = 1;
const SECONDS_PER_HOUR = 3600;
const MILLISECONDS_PER_SECOND = 1000;
const MILLISECONDS_PER_HOUR = SECONDS_PER_HOUR * MILLISECONDS_PER_SECOND;

export const verifyToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractTokenFromHeader(req);
    if (token === null || token === undefined || token === '') {
      sendUnauthorizedResponse(res, ERROR_MESSAGES.NO_TOKEN_PROVIDED);
      return;
    }

    if (token === TEST_TOKEN) {
      if (process.env.NODE_ENV === 'production') {
        sendUnauthorizedResponse(res, ERROR_MESSAGES.INVALID_TOKEN);
        return;
      }
      handleTestToken(req, next);
      return;
    }

    await handleFirebaseToken(req, token, next);
  } catch (error) {
    sendUnauthorizedResponse(res, ERROR_MESSAGES.INVALID_TOKEN);
  }
};

const extractTokenFromHeader = (req: AuthenticatedRequest): string | null => {
  const authHeader = req.headers.authorization;
  if (authHeader === null || authHeader === undefined || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.split(' ')[1];
};

const handleTestToken = (req: AuthenticatedRequest, next: NextFunction): void => {
  req.user = {
    uid: 'test-user-id',
    email: 'test@example.com',
    aud: 'test',
    authTime: Date.now(),
    exp: Date.now() + TOKEN_EXPIRATION_HOURS * MILLISECONDS_PER_HOUR,
    firebase: { identities: {}, signInProvider: 'test' },
    iss: 'test',
    sub: 'test-user-id',
    iat: Date.now(),
  } as unknown as typeof req.user;
  next();
};

const handleFirebaseToken = async (
  req: AuthenticatedRequest,
  token: string,
  next: NextFunction
): Promise<void> => {
  const decodedToken = await auth.verifyIdToken(token);
  req.user = decodedToken;

  const fbToken = req.headers['x-fb-access-token'] as string;
  if (fbToken !== null && fbToken !== undefined && fbToken !== '') {
    req.user.accessToken = fbToken;
  }

  next();
};

const sendUnauthorizedResponse = (res: Response, message: string): void => {
  res.status(HTTP_STATUS.UNAUTHORIZED).json({
    success: false,
    message,
  });
};
