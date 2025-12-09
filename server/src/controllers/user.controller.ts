import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { ERROR_MESSAGES, HTTP_STATUS } from '../constants';
import { auth, db } from '../config/firebase';
import { UserProfileDTO, UserPreferencesDTO, ApiResponse } from '../types/dtos';
import { socialAccountsService } from '../services/socialAccounts.service';
import { facebookService } from '../services/platforms/facebook';
import { instagramService } from '../services/platforms/instagram/instagram.service';
import { googleService } from '../services/platforms/google/google.service';
import { draftsRepository } from '../repositories/drafts.repository';

export const userController = {
  
  getProfile: async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        return res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: ERROR_MESSAGES.UNAUTHORIZED
        });
      }

      
      const userRecord = await auth.getUser(userId);

      
      const userDoc = await db.collection('users').doc(userId).get();
      const userData = userDoc.data();

      const profile: UserProfileDTO = {
        uid: userRecord.uid,
        email: userRecord.email || '',
        displayName: userRecord.displayName || '',
        photoURL: userRecord.photoURL,
        emailVerified: userRecord.emailVerified,
        createdAt: new Date(userRecord.metadata.creationTime),
        lastLogin: new Date(userRecord.metadata.lastSignInTime || userRecord.metadata.creationTime),
        preferences: userData?.preferences as UserPreferencesDTO
      };

      const response: ApiResponse<UserProfileDTO> = {
        success: true,
        data: profile
      };

      res.json(response);
    } catch (error: any) {
      console.error('Get Profile Error:', error);
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: error.message || ERROR_MESSAGES.INTERNAL_SERVER_ERROR
      });
    }
  },

  
  updateProfile: async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        return res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: ERROR_MESSAGES.UNAUTHORIZED
        });
      }

      const { displayName, photoURL, preferences } = req.body;

      
      const updateData: any = {};
      if (displayName !== undefined) updateData.displayName = displayName;
      if (photoURL !== undefined) updateData.photoURL = photoURL;

      if (Object.keys(updateData).length > 0) {
        await auth.updateUser(userId, updateData);
      }

      
      if (preferences) {
        await db.collection('users').doc(userId).set(
          { preferences, updatedAt: new Date() },
          { merge: true }
        );
      }

      
      const userRecord = await auth.getUser(userId);
      const userDoc = await db.collection('users').doc(userId).get();
      const userData = userDoc.data();

      const profile: UserProfileDTO = {
        uid: userRecord.uid,
        email: userRecord.email || '',
        displayName: userRecord.displayName || '',
        photoURL: userRecord.photoURL,
        emailVerified: userRecord.emailVerified,
        createdAt: new Date(userRecord.metadata.creationTime),
        lastLogin: new Date(userRecord.metadata.lastSignInTime || userRecord.metadata.creationTime),
        preferences: userData?.preferences as UserPreferencesDTO
      };

      const response: ApiResponse<UserProfileDTO> = {
        success: true,
        data: profile,
        message: 'Profile updated successfully'
      };

      res.json(response);
    } catch (error: any) {
      console.error('Update Profile Error:', error);
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: error.message || ERROR_MESSAGES.INTERNAL_SERVER_ERROR
      });
    }
  },

  
  getStats: async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        return res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: ERROR_MESSAGES.UNAUTHORIZED
        });
      }

      
      const accounts = await socialAccountsService.getUserSocialAccounts(userId);

      
      let totalPosts = 0;
      let totalEngagement = 0;

      for (const account of accounts) {
        try {
          if (account.provider === 'facebook_page') {
            const posts = await facebookService.getPosts(account.providerId, account.accessToken);
            totalPosts += posts?.length || 0;
            
            posts?.forEach((p: any) => {
              totalEngagement += (p.likes?.summary?.total_count || 0) +
                (p.comments?.summary?.total_count || 0) +
                (p.shares?.count || 0);
            });
          } else if (account.provider === 'instagram_business') {
            const media = await instagramService.getInstagramMedia(account.providerId, account.accessToken, true);
            totalPosts += media?.length || 0;
            media?.forEach((m: any) => {
              totalEngagement += (m.like_count || 0) + (m.comments_count || 0);
            });
          } else if (account.provider === 'google_business') {
            const posts = await googleService.getPosts(account.providerId, account.accessToken);
            totalPosts += posts?.length || 0;
          }
        } catch (err) {
          console.error(`Failed to get stats for account ${account.id}:`, err);
        }
      }

      const stats = {
        totalAccounts: accounts.length,
        accountsByPlatform: {
          facebook: accounts.filter((a: any) => a.provider === 'facebook_page').length,
          instagram: accounts.filter((a: any) => a.provider === 'instagram_business').length,
          google: accounts.filter((a: any) => a.provider === 'google_business').length
        },
        totalPosts,
        totalEngagement,
        avgEngagementPerPost: totalPosts > 0 ? Math.round(totalEngagement / totalPosts) : 0
      };

      const response: ApiResponse = {
        success: true,
        data: stats
      };

      res.json(response);
    } catch (error: any) {
      console.error('Get Stats Error:', error);
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: error.message || ERROR_MESSAGES.INTERNAL_SERVER_ERROR
      });
    }
  },

  
  deleteAccount: async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        return res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: ERROR_MESSAGES.UNAUTHORIZED
        });
      }

      
      await db.collection('users').doc(userId).delete();

      
      const accountsSnapshot = await db.collection('socialAccounts')
        .where('userId', '==', userId)
        .get();

      const deletePromises = accountsSnapshot.docs.map(doc => doc.ref.delete());
      await Promise.all(deletePromises);

      
      const drafts = await draftsRepository.getDrafts(userId);
      await Promise.all(drafts.map((draft: any) => draftsRepository.deleteDraft(draft.id)));

      
      await auth.deleteUser(userId);

      const response: ApiResponse = {
        success: true,
        message: 'Account deleted successfully'
      };

      res.json(response);
    } catch (error: any) {
      console.error('Delete Account Error:', error);
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: error.message || ERROR_MESSAGES.INTERNAL_SERVER_ERROR
      });
    }
  },

  
  getCurrentUser: async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        return res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: ERROR_MESSAGES.UNAUTHORIZED
        });
      }

      res.json({
        success: true,
        data: {
          uid: req.user?.uid,
          email: req.user?.email,
          name: req.user?.name
        }
      });
    } catch (error: any) {
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: error.message || ERROR_MESSAGES.INTERNAL_SERVER_ERROR
      });
    }
  }
};