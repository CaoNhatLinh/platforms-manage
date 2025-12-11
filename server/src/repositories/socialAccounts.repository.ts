import { db } from '../config/firebase.config';
import { Timestamp } from 'firebase-admin/firestore';
import { COLLECTIONS } from '../constants';
import { SocialAccount } from '../types';

export class SocialAccountsRepository {
  private collection = db.collection(COLLECTIONS.SOCIAL_ACCOUNTS);

  async createSocialAccount(accountData: SocialAccount): Promise<SocialAccount> {
    try {
      const docRef = this.collection.doc();
      const now = Timestamp.now();

      const sanitizedData: any = {
        id: docRef.id,
        userId: accountData.userId,
        provider: accountData.provider,
        providerId: accountData.providerId,
        name: accountData.name,
        accessToken: accountData.accessToken,
        createdAt: now,
        updatedAt: now
      };

      if (accountData.refreshToken) {
        sanitizedData.refreshToken = accountData.refreshToken;
      }

      if (accountData.avatar) {
        sanitizedData.avatar = accountData.avatar;
      }

      if (accountData.connectedInstagram) {
        sanitizedData.connectedInstagram = accountData.connectedInstagram;
      }

      if (accountData.expiresAt) {
        sanitizedData.expiresAt = Timestamp.fromDate(accountData.expiresAt);
      }

      await docRef.set(sanitizedData);
      return { ...accountData, id: docRef.id };
    } catch (error) {
      throw new Error(`Failed to create social account: ${error}`);
    }
  }

  async getSocialAccountsByUserId(userId: string): Promise<SocialAccount[]> {
    try {
      const snapshot = await this.collection
        .where('userId', '==', userId)
        .orderBy('createdAt', 'desc')
        .get();

      return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          createdAt: data.createdAt?.toDate(),
          updatedAt: data.updatedAt?.toDate(),
          expiresAt: data.expiresAt?.toDate()
        } as SocialAccount;
      });
    } catch (error) {
      throw new Error(`Failed to get social accounts: ${error}`);
    }
  }

  async getSocialAccountById(accountId: string): Promise<SocialAccount | null> {
    try {
      const doc = await this.collection.doc(accountId).get();
      if (!doc.exists) return null;

      const data = doc.data();
      return {
        ...data,
        id: doc.id,
        createdAt: data?.createdAt?.toDate(),
        updatedAt: data?.updatedAt?.toDate(),
        expiresAt: data?.expiresAt?.toDate()
      } as SocialAccount;
    } catch (error) {
      throw new Error(`Failed to get social account: ${error}`);
    }
  }

  async updateSocialAccount(accountId: string, updates: Partial<SocialAccount>): Promise<void> {
    try {
      const updateData: any = {
        updatedAt: Timestamp.now()
      };

      if (updates.accessToken) updateData.accessToken = updates.accessToken;
      if (updates.refreshToken) updateData.refreshToken = updates.refreshToken;
      if (updates.expiresAt) updateData.expiresAt = Timestamp.fromDate(updates.expiresAt);
      if (updates.avatar) updateData.avatar = updates.avatar;
      if (updates.name) updateData.name = updates.name;

      await this.collection.doc(accountId).update(updateData);
    } catch (error) {
      throw new Error(`Failed to update social account: ${error}`);
    }
  }

  async deleteSocialAccount(accountId: string): Promise<void> {
    try {
      await this.collection.doc(accountId).delete();
    } catch (error) {
      throw new Error(`Failed to delete social account: ${error}`);
    }
  }

  async getSocialAccountByProviderAndId(userId: string, provider: string, providerId: string): Promise<SocialAccount | null> {
    try {
      const snapshot = await this.collection
        .where('userId', '==', userId)
        .where('provider', '==', provider)
        .where('providerId', '==', providerId)
        .limit(1)
        .get();

      if (snapshot.empty) return null;

      const doc = snapshot.docs[0];
      const data = doc.data();
      return {
        ...data,
        id: doc.id,
        createdAt: data.createdAt?.toDate(),
        updatedAt: data.updatedAt?.toDate(),
        expiresAt: data.expiresAt?.toDate()
      } as SocialAccount;
    } catch (error) {
      throw new Error(`Failed to get social account by provider: ${error}`);
    }
  }

  /**
   * Find account by ID and verify ownership
   */
  async findByIdAndUser(accountId: string, userId: string): Promise<SocialAccount | null> {
    try {
      const doc = await this.collection.doc(accountId).get();
      if (!doc.exists) return null;

      const data = doc.data();
      if (data?.userId !== userId) return null;

      return {
        ...data,
        id: doc.id,
        createdAt: data?.createdAt?.toDate(),
        updatedAt: data?.updatedAt?.toDate(),
        expiresAt: data?.expiresAt?.toDate()
      } as SocialAccount;
    } catch (error) {
      throw new Error(`Failed to find account: ${error}`);
    }
  }
}

export const socialAccountsRepository = new SocialAccountsRepository();