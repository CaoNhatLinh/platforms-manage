
export interface AccountDTO {
  id: string;
  name: string;
  platform: 'facebook' | 'instagram' | 'google' | 'tiktok';
  provider: string;
  providerId: string;
  avatar?: string;
  username?: string;
  isConnected: boolean;
  lastSync?: Date;
}

export interface AccountHealthDTO {
  accountId: string;
  platform: 'facebook' | 'instagram' | 'google' | 'tiktok';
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
export enum AccountStatus {
  CONNECTED = 'CONNECTED',
  WARNING = 'WARNING',
  DISCONNECTED = 'DISCONNECTED',
  EXPIRED = 'EXPIRED',
  RECONNECT_REQUIRED = 'RECONNECT_REQUIRED',
}
export interface HealthIssue {
  type: string;
  severity: 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';
  message: string;
  detectedAt: Date;
  resolvedAt?: Date;
}
export interface SocialAccount {
  id?: string;
  userId: string;
  provider: string;
  providerId: string;
  name: string;
  accessToken: string;
  refreshToken?: string;
  avatar?: string;
  expiresAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
  connectedInstagram?: {
    id: string;
    username: string;
    avatar?: string;
  };
  category?: string;
  metadata?: Record<string, unknown>;
  healthStatus?: AccountStatus;
  healthIssues?: HealthIssue[];
  lastHealthCheck?: Date;
}
export interface Post {
  id: string;
  content: string;
  platform: string;
  status: string;
  userId: string;
  accountId: string;
  createdAt: Date;
  updatedAt?: Date;
  scheduledAt?: Date;
  mediaUrls?: string[];
}
