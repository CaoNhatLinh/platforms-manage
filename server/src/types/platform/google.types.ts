
export interface GoogleBusinessLocation {
  name: string; // Accounts/{id}/locations/{id}
  title: string;
  storefrontAddress?: {
    addressLines?: string[];
    locality?: string;
    postalCode?: string;
    regionCode?: string;
  };
}

export interface GooglePost {
  name: string; // Full resource name
  languageCode?: string;
  summary?: string;
  callToAction?: {
    actionType: string;
    url?: string;
  };
  media?: {
    mediaFormat: 'PHOTO' | 'VIDEO';
    sourceUrl: string;
    thumbnailUrl?: string;
  }[];
  createTime: string;
  updateTime: string;
  state?: 'LOCAL_POST_STATE_UNSPECIFIED' | 'REJECTED' | 'LIVE' | 'PROCESSING';
}

export interface GoogleInsights {
  views?: number;
  clicks?: number;
  calls?: number;
  directionRequests?: number;
}
