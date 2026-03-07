/**
 * UserUseCase
 *
 * Application Layer - Use Case cho User profile & stats
 */

import { auth, db } from '../../../config/firebase.config';
import { UserId } from '../../../domain/entities/Post';
import { ILogger } from '../../../domain/ports/ILogger';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
export interface UserProfile {
  id: string;
  email?: string;
  displayName?: string;
  photoUrl?: string;
}

export interface UpdateProfileData {
  displayName?: string;
  photoUrl?: string;
}

export interface UserStats {
  totalAccounts: number;
  totalPosts: number;
  accountsByPlatform: Record<string, number>;
}

export interface IUserUseCase {
  getProfile(userId: string): Promise<UserProfile>;
  updateProfile(userId: string, data: UpdateProfileData): Promise<void>;
  getStats(userId: string): Promise<UserStats>;
  deleteAccount(userId: string): Promise<void>;
}

export class UserUseCase implements IUserUseCase {
  constructor(
    private readonly accountRepository: ISocialAccountRepository,
    private readonly postRepository: IPostRepository,
    private readonly logger: ILogger
  ) {}

  /**
   * Lấy user profile từ Firebase Auth
   */
  public async getProfile(userId: string): Promise<UserProfile> {
    try {
      const userRecord = await auth.getUser(userId);

      return {
        id: userRecord.uid,
        email: userRecord.email,
        displayName: userRecord.displayName,
        photoUrl: userRecord.photoURL,
      };
    } catch (error) {
      this.logger.warn('Failed to get user profile', { userId });
      return {
        id: userId,
      };
    }
  }

  /**
   * Update user profile
   */
  public async updateProfile(userId: string, data: UpdateProfileData): Promise<void> {
    try {
      await auth.updateUser(userId, {
        displayName: data.displayName,
        photoURL: data.photoUrl,
      });

      this.logger.info('User profile updated', { userId });
    } catch (error) {
      this.logger.error('Failed to update profile', {
        userId,
        metadata: { error: error instanceof Error ? error.message : 'Unknown error' },
      });
      throw error;
    }
  }

  /**
   * Lấy thống kê của user
   */
  public async getStats(userId: string): Promise<UserStats> {
    const accounts = await this.accountRepository.findByUserId(userId);
    const posts = await this.postRepository.findByUserId({ value: userId } as UserId);

    // Đếm accounts theo platform
    const accountsByPlatform: Record<string, number> = {};
    for (const account of accounts) {
      const platform = account.provider;
      accountsByPlatform[platform] = (accountsByPlatform[platform] || 0) + 1;
    }

    return {
      totalAccounts: accounts.length,
      totalPosts: posts.length,
      accountsByPlatform,
    };
  }

  /**
   * Xóa tài khoản user và tất cả dữ liệu liên quan
   */
  public async deleteAccount(userId: string): Promise<void> {
    this.logger.info('Deleting user account', { userId });

    try {
      const accounts = await this.accountRepository.findByUserId(userId);
      for (const account of accounts) {
        if (account.id) {
          await this.accountRepository.delete(account.id);
        }
      }
      await auth.deleteUser(userId);

      this.logger.info('User account deleted', { userId });
    } catch (error) {
      this.logger.error('Failed to delete account', {
        userId,
        metadata: { error: error instanceof Error ? error.message : 'Unknown error' },
      });
      throw error;
    }
  }
}
