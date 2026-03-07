export type PlatformProvider =
  | 'facebook_page'
  | 'instagram_business'
  | 'google_business'
  | 'tiktok_business';
export type Platform = 'facebook' | 'instagram' | 'google' | 'tiktok';
const PROVIDER_TO_PLATFORM: Record<PlatformProvider, Platform> = {
  facebook_page: 'facebook',
  instagram_business: 'instagram',
  google_business: 'google',
  tiktok_business: 'tiktok',
};
export const toPlatformName = (provider: string): Platform => {
  const normalized = provider.replace('_business', '').replace('_page', '') as Platform;

  if (provider in PROVIDER_TO_PLATFORM) {
    return PROVIDER_TO_PLATFORM[provider as PlatformProvider];
  }
  if (['facebook', 'instagram', 'google', 'tiktok'].includes(normalized)) {
    return normalized;
  }

  return normalized;
};
export const isValidProvider = (provider: string): provider is PlatformProvider => {
  return provider in PROVIDER_TO_PLATFORM;
};
export const toProviderName = (platform: Platform): PlatformProvider => {
  const map: Record<Platform, PlatformProvider> = {
    facebook: 'facebook_page',
    instagram: 'instagram_business',
    google: 'google_business',
    tiktok: 'tiktok_business',
  };
  return map[platform];
};
