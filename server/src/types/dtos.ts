
export interface PostEngagementDTO {
    shares?: number;
    likes?: number;
    comments?: number;
}

export interface PostDTO {
    id: string;
    userId: string;
    content: string;
    platform: 'facebook' | 'instagram' | 'google';
    accountId: string;
    accountName: string;
    account?: {
        id: string;
        name: string;
        avatarUrl?: string;
        providerId?: string;
    };
    status: 'published' | 'scheduled' | 'draft' | 'failed';
    visibility: string;
    mediaType: 'video' | 'image' | 'carousel' | 'text';
    mediaUrls?: string[];
    thumbnailUrl?: string;
    link?: string;
    isReel?: boolean;
    reelTitle?: string;
    scheduledTime?: Date;
    publishedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
    engagement?: PostEngagementDTO;
    socialAccountIds?: string[];
}

export interface PaginatedResponse<T> {
    success: boolean;
    data: T[];
    meta: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasMore: boolean;
        timestamp?: string;
    };
    message?: string;
}

export interface ApiResponse<T = any> {
    success: boolean;
    message?: string;
    data?: T;
    meta?: any;
    error?: string;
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

export interface UserPreferencesDTO {
    theme?: 'light' | 'dark';
    notifications?: boolean;
    language?: string;
    [key: string]: any;
}

export interface UserProfileDTO {
    uid: string;
    email: string;
    displayName: string;
    photoURL?: string;
    emailVerified: boolean;
    createdAt: Date;
    lastLogin: Date;
    preferences: UserPreferencesDTO;
}
