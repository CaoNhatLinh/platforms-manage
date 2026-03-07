
import admin from 'firebase-admin';

import { ISocialAccountRepository, FindOptions } from '../../domain/ports/ISocialAccountRepository';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '../../domain/errors/DomainError';
import { Platform } from '../../domain/value-objects/Platform';
import { SocialAccount } from '../../types';
import { PlatformProvider } from '../../types/platform.types';

interface HealthIssueDoc {
  type: string;
  severity: string;
  message: string;
  detectedAt: admin.firestore.Timestamp;
  resolvedAt?: admin.firestore.Timestamp;
}

interface FirebaseAccountDoc {
  userId: string;
  provider: string;
  providerId: string;
  name: string;
  accessToken: string;
  refreshToken?: string;
  avatar?: string;
  expiresAt?: admin.firestore.Timestamp;
  createdAt?: admin.firestore.Timestamp;
  updatedAt?: admin.firestore.Timestamp;
  connectedInstagram?: {
    id: string;
    username: string;
    avatar?: string;
  };
  category?: string;
  metadata?: Record<string, unknown>;
  healthStatus?: string;
  healthIssues?: HealthIssueDoc[];
  lastHealthCheck?: admin.firestore.Timestamp;
}

export class FirebaseSocialAccountRepository implements ISocialAccountRepository {
  constructor(private readonly firestore: admin.firestore.Firestore) {}

  public async findById(id: string): Promise<SocialAccount | null> {
    const doc = await this.firestore.collection('social_accounts').doc(id).get();

    if (!doc.exists) {
      return null;
    }

    return this.mapToSocialAccount(doc.id, doc.data() as FirebaseAccountDoc);
  }

  public async findByUserId(userId: string, options?: FindOptions): Promise<SocialAccount[]> {
    try {
      const query: admin.firestore.Query = this.firestore
        .collection('social_accounts')
        .where('userId', '==', userId);

      const snapshot = await query.get();
      let accounts = snapshot.docs.map((doc) =>
        this.mapToSocialAccount(doc.id, doc.data() as FirebaseAccountDoc)
      );

      accounts = this.applyOptions(accounts, options);
      return accounts;
    } catch (error) {
      return [];
    }
  }

  public async findByProviderAndId(
    userId: string,
    provider: PlatformProvider,
    providerId: string
  ): Promise<SocialAccount | null> {
    const snapshot = await this.firestore
      .collection('social_accounts')
      .where('userId', '==', userId)
      .where('provider', '==', provider)
      .where('providerId', '==', providerId)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return null;
    }

    const doc = snapshot.docs[0];
    return this.mapToSocialAccount(doc.id, doc.data() as FirebaseAccountDoc);
  }

  public async findByPlatformAndUser(userId: string, platform: Platform): Promise<SocialAccount[]> {
    const accounts = await this.findByUserId(userId);
    return accounts.filter((acc) => acc.provider === platform.toString());
  }

  public async countByUserId(userId: string, search?: string): Promise<number> {
    const accounts = await this.findByUserId(userId, { search });
    return accounts.length;
  }

  public async create(account: Omit<SocialAccount, 'id'>): Promise<SocialAccount> {
    const prefix = this.getProviderPrefix(account.provider);
    const customId = `${prefix}${this.firestore.collection('social_accounts').doc().id}`;
    const docRef = this.firestore.collection('social_accounts').doc(customId);

    const data: FirebaseAccountDoc = {
      userId: account.userId,
      provider: account.provider,
      providerId: account.providerId,
      name: account.name,
      accessToken: account.accessToken,
      refreshToken: account.refreshToken,
      avatar: account.avatar,
      expiresAt:
        account.expiresAt !== null && account.expiresAt !== undefined
          ? admin.firestore.Timestamp.fromDate(account.expiresAt)
          : undefined,
      createdAt: admin.firestore.Timestamp.now(),
      updatedAt: admin.firestore.Timestamp.now(),
      connectedInstagram: account.connectedInstagram,
    };

    await docRef.set(data);

    return {
      id: docRef.id,
      ...account,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  public async update(id: string, data: Partial<SocialAccount>): Promise<SocialAccount> {
    const updateData = this.buildUpdateData(data);
    await this.firestore.collection('social_accounts').doc(id).update(updateData);

    const updated = await this.findById(id);
    if (updated === null || updated === undefined) {
      throw new ValidationError(
        { requestId: '', businessId: id, platform: 'social_accounts', action: 'update_account' },
        'Account not found after update'
      );
    }

    return updated;
  }

  async updateAvatar(id: string, avatarUrl: string): Promise<void> {
    const docRef = this.firestore.collection('social_accounts').doc(id);
    await docRef.update({
      avatar: avatarUrl,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  public async delete(id: string): Promise<void> {
    await this.firestore.collection('social_accounts').doc(id).delete();
  }

  private mapToSocialAccount(id: string, data: FirebaseAccountDoc): SocialAccount {
    return {
      id,
      userId: data.userId,
      provider: data.provider,
      providerId: data.providerId,
      name: data.name,
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      avatar: data.avatar,
      expiresAt: data.expiresAt?.toDate(),
      createdAt: data.createdAt?.toDate(),
      updatedAt: data.updatedAt?.toDate(),
      connectedInstagram: data.connectedInstagram,
      category: data.category,
      metadata: data.metadata,
      healthStatus: data.healthStatus as SocialAccount['healthStatus'],
      healthIssues:
        data.healthIssues !== null && data.healthIssues !== undefined
          ? data.healthIssues.map((issue) => ({
              type: issue.type,
              severity: issue.severity as 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL',
              message: issue.message,
              detectedAt: issue.detectedAt.toDate(),
              resolvedAt: issue.resolvedAt?.toDate(),
            }))
          : undefined,
      lastHealthCheck: data.lastHealthCheck?.toDate(),
    };
  }

  private getProviderPrefix(provider: string): string {
    if (provider.includes('facebook')) {
      return 'fb_';
    }
    if (provider.includes('instagram')) {
      return 'ig_';
    }
    if (provider.includes('tiktok')) {
      return 'tiktok_';
    }
    if (provider.includes('google')) {
      return 'google_';
    }
    throw new DomainError({
      code: ErrorCode.INTERNAL_ERROR,
      severity: ErrorSeverity.CRITICAL,
      safeMessage: `Critical: Cannot create account. Unknown provider: ${provider}`,
      context: { requestId: '', businessId: 'system', platform: 'social_accounts', action: 'create_account' },
      isRecoverable: false,
    });
  }

  private applyOptions(accounts: SocialAccount[], options?: FindOptions): SocialAccount[] {
    let filteredAccounts = accounts;

    if (options?.search !== null && options?.search !== undefined && options.search !== '') {
      const searchLower = options.search.toLowerCase();
      filteredAccounts = filteredAccounts.filter((acc) =>
        acc.name?.toLowerCase().includes(searchLower)
      );
    }
    if (options?.offset !== null && options?.offset !== undefined && options.offset > 0) {
      filteredAccounts = filteredAccounts.slice(options.offset);
    }
    if (options?.limit !== null && options?.limit !== undefined && options.limit > 0) {
      filteredAccounts = filteredAccounts.slice(0, options.limit);
    }

    return filteredAccounts;
  }

  private buildUpdateData(data: Partial<SocialAccount>): Record<string, unknown> {
    const updateData: Record<string, unknown> = {
      updatedAt: admin.firestore.Timestamp.now(),
    };
    const basicFields = [
      'provider',
      'providerId',
      'name',
      'accessToken',
      'refreshToken',
      'avatar',
    ] as const;
    basicFields.forEach((field) => {
      if (data[field] !== undefined) {
        updateData[field] = data[field];
      }
    });
    if (data.connectedInstagram !== undefined) {
      updateData.connectedInstagram = data.connectedInstagram;
    }
    if (data.expiresAt !== undefined) {
      updateData.expiresAt = admin.firestore.Timestamp.fromDate(data.expiresAt);
    }
    if (data.healthStatus !== undefined) {
      updateData.healthStatus = data.healthStatus;
    }
    if (data.healthIssues !== undefined) {
      updateData.healthIssues = data.healthIssues.map((issue) => ({
        type: issue.type,
        severity: issue.severity,
        message: issue.message,
        detectedAt: admin.firestore.Timestamp.fromDate(issue.detectedAt),
        resolvedAt: issue.resolvedAt
          ? admin.firestore.Timestamp.fromDate(issue.resolvedAt)
          : undefined,
      }));
    }
    if (data.lastHealthCheck !== undefined) {
      updateData.lastHealthCheck = admin.firestore.Timestamp.fromDate(data.lastHealthCheck);
    }

    return updateData;
  }
}
