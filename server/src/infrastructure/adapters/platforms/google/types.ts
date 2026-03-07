export interface GoogleLocation {
  name: string;
  locationName: string;
}

export interface GooglePostData {
  name: string;
  languageCode?: string;
  summary?: string;
  callToAction?: {
    actionType: string;
    url: string;
  };
  createTime: string;
  updateTime: string;
  state: string;
  media?: {
    name: string;
    mediaFormat: string;
    sourceUrl: string;
  }[];
}
