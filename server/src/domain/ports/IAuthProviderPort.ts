interface TokenResult {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  openId?: string;
}

interface ProviderUserInfo {
  id: string;
  displayName?: string;
  avatarUrl?: string;
}

interface PageInfo {
  id: string;
  name: string;
  accessToken: string;
  avatarUrl?: string;
  instagramBusinessAccount?: {
    id: string;
    username: string;
    avatar?: string;
  };
}

interface BusinessAccount {
  name: string;
}

interface LocationInfo {
  name: string;
  title: string;
  profilePhotoUrl?: string;
}

interface IAuthProviderPort {
  exchangeCodeForToken(code: string, codeVerifier?: string): Promise<TokenResult>;
  exchangeLongLivedToken(shortLivedToken: string): Promise<string>;
  refreshToken(refreshToken: string): Promise<TokenResult>;
  getUserInfo(accessToken: string): Promise<ProviderUserInfo>;
  getPages(accessToken: string): Promise<PageInfo[]>;
  getBusinessAccounts(accessToken: string): Promise<BusinessAccount[]>;
  getLocations(accessToken: string, accountName: string): Promise<LocationInfo[]>;
}

export {
  BusinessAccount,
  IAuthProviderPort,
  LocationInfo,
  PageInfo,
  ProviderUserInfo,
  TokenResult
};
