/**
 * GetAccountProfileUseCase - Application Layer
 *
 * Use Case: Lấy profile information của social account
 * Tuân thủ Clean Architecture: Application depends on Domain ports
 */

import { DomainError, ErrorCode, ErrorSeverity } from '../../../domain/errors/DomainError';
import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { ILogger } from '../../../domain/ports/ILogger';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { Platform } from '../../../domain/value-objects/Platform';

export interface ProfileInfo {
  id: string;
  name: string;
  username?: string;
  avatar?: string;
  followersCount?: number;
  followingCount?: number;
  postsCount?: number;
  category?: string;
  website?: string;
  bio?: string;
}

export class GetAccountProfileUseCase {
  constructor(
    private readonly accountRepo: ISocialAccountRepository,
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly logger: ILogger
  ) {}

  /**
   * Execute: Lấy profile của account từ platform
   */
  public async execute(userId: string, accountId: string): Promise<ProfileInfo> {
    try {
      const account = await this.accountRepo.findById(accountId);

      if (!account || account.userId !== userId) {
        throw new DomainError({
          code: ErrorCode.NOT_FOUND,
          severity: ErrorSeverity.LOW,
          safeMessage: 'Không tìm thấy tài khoản',
          context: {
            platform: 'unknown',
            action: 'get_profile',
            requestId: '',
            businessId: userId,
          },
          isRecoverable: false,
        });
      }
      const platformName = account.provider.includes('_')
        ? account.provider.split('_')[0]
        : account.provider;

      const platform = Platform.fromString(platformName);
      const adapter = this.adapterFactory.getAdapter(platform);
      const profileData = await adapter.getAccountInfo?.(account.providerId, account.accessToken);
      const profile: ProfileInfo = {
        id: account.providerId,
        name: profileData?.name || account.name,
        username: profileData?.username,
        avatar: profileData?.profilePictureUrl || account.avatar,
        followersCount: profileData?.followersCount,
        followingCount: profileData?.followingCount,
        postsCount: profileData?.mediaCount,
        category: profileData?.category || account.category,
        website: profileData?.website,
        bio: profileData?.biography,
      };

      // Update avatar in database if we got a fresh one from the platform
      if (profileData?.profilePictureUrl && profileData.profilePictureUrl !== account.avatar) {
        try {
          await this.accountRepo.updateAvatar(accountId, profileData.profilePictureUrl);
          this.logger.info('Account avatar updated', {
            requestId: '',
            businessId: userId,
            platform: platformName,
            action: 'update_account_avatar',
            metadata: { accountId },
          });
        } catch (updateError) {
          // Log but don't fail the request
          this.logger.warn('Failed to update account avatar', {
            requestId: '',
            businessId: userId,
            platform: platformName,
            action: 'update_account_avatar',
            metadata: { accountId, error: (updateError as Error).message },
          });
        }
      }

      this.logger.info('Account profile retrieved', {
        requestId: '',
        businessId: userId,
        platform: platformName,
        action: 'get_account_profile',
        metadata: { accountId },
      });

      return profile;
    } catch (error) {
      this.logger.error(
        'Failed to get account profile',
        {
          requestId: '',
          businessId: userId,
          platform: 'unknown',
          action: 'get_account_profile',
          metadata: { accountId },
        },
        error as Error
      );

      throw error;
    }
  }
}
