import { SocialAccountsRepository } from '../repositories/socialAccounts.repository';
import { SocialAccount } from '../types';
import { facebookAuthService } from './platforms/meta/facebook/auth.service';
import { googleAuthService } from './platforms/google/auth.service';

export class SocialAccountsService {
  private repository = new SocialAccountsRepository();


  async connectFacebookAccountWithCode(
    userId: string,
    authorizationCode: string
  ): Promise<SocialAccount[]> {
    try {
      const userAccessToken = await facebookAuthService.exchangeCodeForToken(authorizationCode);
      return await this.connectFacebookAccount(userId, userAccessToken);
    } catch (error: any) {
      throw error;
    }
  }


  async connectFacebookAccount(
    userId: string,
    userAccessToken: string
  ): Promise<SocialAccount[]> {
    try {
      const pages = await facebookAuthService.getPages(userAccessToken);
      const createdAccounts: SocialAccount[] = [];

      for (const page of pages) {
        // Exchange for long-lived token
        let longLivedToken = await facebookAuthService.getExchangeToken(page.access_token);

        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 60);

        const facebookAccount: Omit<SocialAccount, 'id'> = {
          userId,
          provider: 'facebook_page',
          providerId: page.id,
          name: page.name,
          accessToken: longLivedToken,
          avatar: page.picture?.data?.url,
          expiresAt,
          connectedInstagram: page.instagram_business_account ? {
            instagramId: page.instagram_business_account.id,
            username: page.instagram_business_account.username
          } : undefined
        };

        const savedAccount = await this.repository.createSocialAccount(facebookAccount);
        createdAccounts.push(savedAccount);

        if (page.instagram_business_account) {
          const instagramAccount: Omit<SocialAccount, 'id'> = {
            userId,
            provider: 'instagram_business',
            providerId: page.instagram_business_account.id,
            name: page.instagram_business_account.username,
            accessToken: longLivedToken,
            avatar: page.instagram_business_account.profile_picture_url,
            expiresAt
          };

          const savedIgAccount = await this.repository.createSocialAccount(instagramAccount);
          createdAccounts.push(savedIgAccount);
        }
      }

      return createdAccounts;
    } catch (error: any) {
      throw new Error(`Failed to connect Facebook account: ${error.message || error}`);
    }
  }


  async connectGoogleAccountWithCode(
    userId: string,
    authorizationCode: string
  ): Promise<SocialAccount[]> {
    try {
      const { access_token, refresh_token } = await googleAuthService.exchangeCodeForTokens(authorizationCode);

      if (!refresh_token) {
        throw new Error('No refresh token received from Google. User may need to re-authorize with prompt=consent');
      }

      return await this.fetchAndSaveGoogleAccounts(userId, access_token, refresh_token);
    } catch (error: any) {
      throw error;
    }
  }


  async fetchAndSaveGoogleAccounts(
    userId: string,
    accessToken: string,
    refreshToken: string
  ): Promise<SocialAccount[]> {
    try {
      const accounts = await googleAuthService.getBusinessAccounts(accessToken);
      const createdAccounts: SocialAccount[] = [];

      for (const account of accounts) {
        const locations = await googleAuthService.getLocations(accessToken, account.name);

        for (const location of locations) {
          const expiresAt = new Date();
          expiresAt.setHours(expiresAt.getHours() + 1);

          const googleAccount: Omit<SocialAccount, 'id'> = {
            userId,
            provider: 'google_business',
            providerId: `${account.name}/${location.name}`,
            name: location.title,
            accessToken: accessToken,
            refreshToken: refreshToken,
            avatar: location.profile?.profilePhotoUrl,
            expiresAt
          };

          const savedAccount = await this.repository.createSocialAccount(googleAccount);
          createdAccounts.push(savedAccount);
        }
      }

      return createdAccounts;
    } catch (error: any) {
      throw new Error(`Failed to fetch Google Business accounts: ${error.message || error}`);
    }
  }


  async connectGoogleAccount(
    userId: string,
    authorizationCode: string
  ): Promise<SocialAccount[]> {
    return this.connectGoogleAccountWithCode(userId, authorizationCode);
  }


  async refreshGoogleToken(accountId: string): Promise<void> {
    const account = await this.repository.getSocialAccountById(accountId);
    if (!account || account.provider !== 'google_business' || !account.refreshToken) {
      throw new Error('Invalid Google account or no refresh token');
    }

    try {
      const access_token = await googleAuthService.refreshAccessToken(account.refreshToken);
      const newExpiry = new Date();
      newExpiry.setHours(newExpiry.getHours() + 1);

      await this.repository.updateSocialAccount(accountId, {
        accessToken: access_token,
        expiresAt: newExpiry
      });
    } catch (error: any) {
      throw new Error(`Failed to refresh Google token: ${error.message || error}`);
    }
  }


  async ensureValidGoogleToken(accountId: string): Promise<string> {
    const account = await this.repository.getSocialAccountById(accountId);
    if (!account || account.provider !== 'google_business') {
      throw new Error('Invalid Google account');
    }

    const now = new Date();
    const expiryTime = account.expiresAt ? new Date(account.expiresAt) : new Date(0);
    const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60 * 1000);

    if (expiryTime < fiveMinutesFromNow) {
      await this.refreshGoogleToken(accountId);
      const updatedAccount = await this.repository.getSocialAccountById(accountId);
      return updatedAccount!.accessToken;
    }

    return account.accessToken;
  }


  async getUserSocialAccounts(userId: string): Promise<SocialAccount[]> {
    return this.repository.getSocialAccountsByUserId(userId);
  }


  async disconnectSocialAccount(userId: string, accountId: string): Promise<void> {
    const account = await this.repository.getSocialAccountById(accountId);
    if (!account || account.userId !== userId) {
      throw new Error('Account not found or access denied');
    }

    await this.repository.deleteSocialAccount(accountId);
  }
}

export const socialAccountsService = new SocialAccountsService();