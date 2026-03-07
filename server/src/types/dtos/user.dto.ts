
export interface UserPreferencesDTO {
  theme?: 'light' | 'dark';
  notifications?: boolean;
  language?: string;
  [key: string]: unknown;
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
