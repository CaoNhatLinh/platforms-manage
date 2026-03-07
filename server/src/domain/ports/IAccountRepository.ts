import { AccountId, UserId } from '../entities/Post';
import { Platform } from '../value-objects/Platform';

interface SocialAccount {
  readonly id: AccountId;
  readonly userId: UserId;
  readonly platform: Platform;
  readonly platformAccountId: string;
  readonly displayName: string;
  readonly accessToken: string;
  readonly isActive: boolean;
}

interface IAccountRepository {
  findByUserId(userId: UserId): Promise<SocialAccount[]>;
  findById(accountId: AccountId): Promise<SocialAccount | null>;
  findByPlatformAndUser(userId: UserId, platform: Platform): Promise<SocialAccount[]>;
}

export { IAccountRepository, SocialAccount };
