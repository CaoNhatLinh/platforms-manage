import { Request } from 'express';
import { DecodedIdToken } from 'firebase-admin/auth';


export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: any;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

declare global {
  namespace Express {
    interface User extends DecodedIdToken {
      accessToken?: string;
    }
  }
}

export interface AuthenticatedRequest extends Request {
  user?: Express.User;
}

export interface SocialAccount {
  id?: string;
  userId: string;
  provider: 'facebook_page' | 'instagram_business' | 'google_business';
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

export interface Post {
  id?: string;
  userId: string;
  content: string;
  mediaUrl?: string;
  mediaUrls?: string[];
  link?: string;
  scheduledTime?: Date;
  status: 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'FAILED';
  platform: 'facebook' | 'instagram' | 'twitter' | 'linkedin' | 'google';
  socialAccountIds?: string[]; 
  platformSpecific?: Record<string, any>;
  publishingResults?: any[];
  createdAt?: Date;
  updatedAt?: Date;
  isReel?: boolean;
  reelTitle?: string;
}