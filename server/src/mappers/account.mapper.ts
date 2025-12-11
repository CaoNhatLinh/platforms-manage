/**
 * Account Mapper
 * Maps raw account data to DTOs
 */

import { AccountDTO, AccountHealthDTO } from '../types/dtos/account.dto';
import { SocialAccount } from '../types/entities';

export const accountMapper = {
    /**
     * Map SocialAccount to AccountDTO
     */
    toDTO(account: SocialAccount): AccountDTO {
        const platform = this.getPlatformFromProvider(account.provider);

        return {
            id: account.id || '',
            name: account.name,
            platform,
            providerId: account.providerId,
            avatar: account.avatar,
            username: account.connectedInstagram?.username,
            isConnected: true,
            lastSync: account.updatedAt
        };
    },

    /**
     * Map multiple accounts to DTOs
     */
    toDTOList(accounts: SocialAccount[]): AccountDTO[] {
        return accounts.map(acc => this.toDTO(acc));
    },

    /**
     * Map to AccountHealthDTO
     */
    toHealthDTO(
        account: SocialAccount,
        health: {
            tokenValid: boolean;
            permissions: string[];
            missingPermissions?: string[];
            status: 'healthy' | 'error' | 'warning';
            message: string;
        }
    ): AccountHealthDTO {
        return {
            accountId: account.id || '',
            platform: this.getPlatformFromProvider(account.provider),
            name: account.name,
            tokenValid: health.tokenValid,
            permissions: health.permissions,
            missingPermissions: health.missingPermissions,
            lastChecked: new Date(),
            status: health.status,
            message: health.message
        };
    },

    /**
     * Extract platform from provider string
     */
    getPlatformFromProvider(provider: string): 'facebook' | 'instagram' | 'google' {
        if (provider === 'facebook_page') return 'facebook';
        if (provider === 'instagram_business') return 'instagram';
        if (provider === 'google_business') return 'google';
        return 'facebook'; // default
    },

    /**
     * Get avatar URL for account
     */
    getAvatarUrl(account: SocialAccount): string {
        if (account.avatar) return account.avatar;

        // Generate from Graph API for Facebook/Instagram
        if (account.provider === 'facebook_page' || account.provider === 'instagram_business') {
            return `https://graph.facebook.com/${account.providerId}/picture?type=square`;
        }

        return '';
    }
};
