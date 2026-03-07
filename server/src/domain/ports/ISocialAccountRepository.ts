import { SocialAccount } from '../../types';
import { PlatformProvider } from '../../types/platform.types';
import { Platform } from '../value-objects/Platform';

interface FindOptions {
  limit?: number;
  offset?: number;
  search?: string;
}

interface ISocialAccountRepository {
  findById(id: string): Promise<SocialAccount | null>;
  findByUserId(userId: string, options?: FindOptions): Promise<SocialAccount[]>;
  findByProviderAndId(
    userId: string,
    provider: PlatformProvider,
    providerId: string
  ): Promise<SocialAccount | null>;
  findByPlatformAndUser(userId: string, platform: Platform): Promise<SocialAccount[]>;
  countByUserId(userId: string, search?: string): Promise<number>;
  create(account: Omit<SocialAccount, 'id'>): Promise<SocialAccount>;
  update(id: string, data: Partial<SocialAccount>): Promise<SocialAccount>;
  updateAvatar(id: string, avatarUrl: string): Promise<void>;
  delete(id: string): Promise<void>;
}

export { ISocialAccountRepository, FindOptions };
