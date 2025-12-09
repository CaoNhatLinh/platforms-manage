/**
 * Account DTOs
 * Data Transfer Objects for accounts
 */

export interface AccountDTO {
    id: string;
    name: string;
    platform: 'facebook' | 'instagram' | 'google';
    providerId: string;
    avatar?: string;
    username?: string;
    isConnected: boolean;
    lastSync?: Date;
}

export interface AccountHealthDTO {
    accountId: string;
    platform: 'facebook' | 'instagram' | 'google';
    name: string;
    tokenValid: boolean;
    permissions: string[];
    missingPermissions?: string[];
    lastChecked: Date;
    status: 'healthy' | 'error' | 'warning';
    message: string;
}

export interface ConnectedAccountDTO {
    id: string;
    provider: string;
    name: string;
    avatar?: string;
    connectedAt: Date;
}
