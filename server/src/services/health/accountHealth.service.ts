import { AccountHealthDTO } from '../../types/dtos';
import { SocialAccount as DBSocialAccount } from '../../types';
import { facebookService } from '../platforms/facebook';
import { instagramService } from '../platforms/instagram/instagram.service';
import { googleService } from '../platforms/google/google.service';

type SocialAccount = DBSocialAccount & { id: string }; 

export const accountHealthService = {
  
  async checkAccountHealth(account: SocialAccount): Promise<AccountHealthDTO> {
    try {
      if (account.provider === 'facebook_page') {
        return await this.checkFacebookHealth(account);
      } else if (account.provider === 'instagram_business') {
        return await this.checkInstagramHealth(account);
      } else if (account.provider === 'google_business') {
        return await this.checkGoogleHealth(account);
      }

      return this.createErrorHealth(account, 'Unsupported platform');
    } catch (error: any) {
      return this.createErrorHealth(account, error.message);
    }
  },

  
  async checkMultipleAccounts(accounts: SocialAccount[]): Promise<AccountHealthDTO[]> {
    const healthChecks = accounts.map(account => this.checkAccountHealth(account));
    return Promise.all(healthChecks);
  },

  
  async checkFacebookHealth(account: SocialAccount): Promise<AccountHealthDTO> {
    try {
      
      const posts = await facebookService.getPosts(account.providerId, account.accessToken);

      if (!posts) {
        return {
          accountId: account.id,
          platform: 'facebook',
          name: account.name,
          tokenValid: false,
          permissions: [],
          missingPermissions: ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts'],
          lastChecked: new Date(),
          status: 'error',
          message: 'Failed to fetch page data'
        };
      }

      
      const requiredPermissions = [
        'pages_show_list',
        'pages_read_engagement',
        'pages_manage_posts'
      ];

      return {
        accountId: account.id,
        platform: 'facebook',
        name: account.name,
        tokenValid: true,
        permissions: requiredPermissions, 
        lastChecked: new Date(),
        status: 'healthy',
        message: 'Account is healthy'
      };
    } catch (error: any) {
      return {
        accountId: account.id,
        platform: 'facebook',
        name: account.name,
        tokenValid: false,
        permissions: [],
        lastChecked: new Date(),
        status: 'error',
        message: error.message || 'Token validation failed'
      };
    }
  },

  
  async checkInstagramHealth(account: SocialAccount): Promise<AccountHealthDTO> {
    try {
      
      const media = await instagramService.getInstagramMedia(account.providerId, account.accessToken, true);

      if (!media) {
        return {
          accountId: account.id,
          platform: 'instagram',
          name: account.name,
          tokenValid: false,
          permissions: [],
          missingPermissions: ['instagram_basic', 'instagram_content_publish'],
          lastChecked: new Date(),
          status: 'error',
          message: 'Failed to fetch account data'
        };
      }

      const requiredPermissions = [
        'instagram_basic',
        'instagram_content_publish'
      ];

      return {
        accountId: account.id,
        platform: 'instagram',
        name: account.name,
        tokenValid: true,
        permissions: requiredPermissions,
        lastChecked: new Date(),
        status: 'healthy',
        message: 'Account is healthy'
      };
    } catch (error: any) {
      return {
        accountId: account.id,
        platform: 'instagram',
        name: account.name,
        tokenValid: false,
        permissions: [],
        lastChecked: new Date(),
        status: 'error',
        message: error.message || 'Token validation failed'
      };
    }
  },

  
  async checkGoogleHealth(account: SocialAccount): Promise<AccountHealthDTO> {
    try {
      
      const posts = await googleService.getPosts(account.providerId, account.accessToken);

      if (!posts) {
        return {
          accountId: account.id,
          platform: 'google',
          name: account.name,
          tokenValid: false,
          permissions: [],
          missingPermissions: ['business.manage'],
          lastChecked: new Date(),
          status: 'error',
          message: 'Failed to fetch location data'
        };
      }

      const requiredPermissions = ['business.manage'];

      return {
        accountId: account.id,
        platform: 'google',
        name: account.name,
        tokenValid: true,
        permissions: requiredPermissions,
        lastChecked: new Date(),
        status: 'healthy',
        message: 'Account is healthy'
      };
    } catch (error: any) {
      return {
        accountId: account.id,
        platform: 'google',
        name: account.name,
        tokenValid: false,
        permissions: [],
        lastChecked: new Date(),
        status: 'error',
        message: error.message || 'Token validation failed'
      };
    }
  },

  
  createErrorHealth(account: SocialAccount, message: string): AccountHealthDTO {
    return {
      accountId: account.id,
      platform: account.provider.split('_')[0] as any,
      name: account.name,
      tokenValid: false,
      permissions: [],
      lastChecked: new Date(),
      status: 'error',
      message
    };
  }
};