import { Response } from 'express';
import { AuthenticatedRequest } from '../../../types';
import { usersRepository } from '../../../repositories/users.repository';
import { ERROR_MESSAGES, HTTP_STATUS } from '../../../constants';

export const verifyAuth = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: ERROR_MESSAGES.USER_NOT_FOUND
      });
    }

    if (!user.uid) {
      console.error('[ERROR] User UID is missing');
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: 'User UID is missing'
      });
    }

    const userData = {
      email: user.email || null,
      displayName: user.name || user.email?.split('@')[0] || 'Unknown User',
      photoURL: user.picture || null,
      createdAt: new Date(),
      lastLogin: new Date()
    };

    await usersRepository.createOrUpdateUser(user.uid, userData);

    res.json({
      success: true,
      message: 'Token is valid',
      data: {
        user: req.user
      }
    });
  } catch (error: any) {
    console.error('Verify Auth Error:', error);
    res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message
    });
  }
};
