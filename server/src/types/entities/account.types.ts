/**
 * Account Entity Types
 * Domain entities for social accounts
 */

export type AccountProvider = 'facebook_page' | 'instagram_business' | 'google_business';

export interface SocialAccount {
    id?: string;
    userId: string;
    provider: AccountProvider;
    providerId: string;
    name: string;
    accessToken: string;
    refreshToken?: string;
    avatar?: string;
    connectedInstagram?: {
        instagramId: string;
        username: string;
    };
    createdAt?: Date;
    updatedAt?: Date;
    expiresAt?: Date;
    category?: string;
    metadata?: {
        category?: string;
        [key: string]: any;
    };
}

export interface AccountConnection {
    accountId: string;
    platform: 'facebook' | 'instagram' | 'google';
    isConnected: boolean;
    lastSync?: Date;
}
