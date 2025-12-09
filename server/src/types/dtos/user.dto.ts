/**
 * User DTOs
 * Data Transfer Objects for users
 */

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

export interface UserSessionDTO {
    uid: string;
    email: string;
    displayName?: string;
    accessToken: string;
}
