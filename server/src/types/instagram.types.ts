
export interface InstagramAccountInsights {
  impressions: number;
  reach: number;
  profileViews: number;
  followerCount: number;
  websiteClicks?: number;
  emailContacts?: number;
  phoneCallClicks?: number;
  getDirectionsClicks?: number;
}

export interface InstagramAccountInfo {
  id: string;
  username: string;
  name?: string;
  biography?: string;
  followersCount: number;
  followsCount: number;
  mediaCount: number;
  profilePictureUrl?: string;
  website?: string;
}

export interface InstagramMediaWithInsights {
  id: string;
  mediaType: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM' | 'REELS';
  mediaUrl?: string;
  thumbnailUrl?: string;
  caption?: string;
  timestamp: string;
  permalink: string;
  insights: {
    engagement?: number;
    impressions?: number;
    reach?: number;
    saved?: number;
    videoViews?: number;
    likes?: number;
    comments?: number;
    shares?: number;
    totalInteractions?: number;
    plays?: number;
  };
}

export interface InstagramAudienceDemographics {
  genderAge?: Record<string, number>;
  locale?: { locale: string; value: number }[];
  country?: { country: string; value: number }[];
  city?: { city: string; value: number }[];
  onlineFollowers?: { hour: number; value: number }[];
}

export interface TimeSeriesData {
  date: string;
  value: number;
}
