import { META_GRAPH_API } from '@constants';

export const extractFacebookPostId = (permalink: string): string | null => {
  try {
    const url = new URL(permalink);
    const pathParts = url.pathname.split('/');
    const postsIndex = pathParts.indexOf('posts');
    if (
      postsIndex !== -1 &&
      pathParts[postsIndex + 1] !== null &&
      pathParts[postsIndex + 1] !== undefined &&
      pathParts[postsIndex + 1].trim() !== ''
    ) {
      return pathParts[postsIndex + 1];
    }
    return null;
  } catch {
    return null;
  }
};
export const extractInstagramMediaId = (permalink: string): string | null => {
  try {
    const url = new URL(permalink);
    const pathParts = url.pathname.split('/').filter(Boolean);
    if (
      pathParts[0] === 'p' &&
      pathParts[1] !== null &&
      pathParts[1] !== undefined &&
      pathParts[1].trim() !== ''
    ) {
      return pathParts[1];
    }
    return null;
  } catch {
    return null;
  }
};
export const buildFacebookApiUrl = (endpoint: string): string => {
  const baseUrl = META_GRAPH_API.BASE_URL;
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${baseUrl}${cleanEndpoint}`;
};
export const buildInstagramApiUrl = (endpoint: string): string => {
  return buildFacebookApiUrl(endpoint);
};
export const addQueryParams = (
  url: string,
  params: Record<string, string | number | boolean>
): string => {
  const urlObj = new URL(url);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      urlObj.searchParams.set(key, String(value));
    }
  });
  return urlObj.toString();
};
export const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};
export const getDomain = (url: string): string | null => {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname;
  } catch {
    return null;
  }
};
export const isMetaUrl = (url: string): boolean => {
  const domain = getDomain(url);
  if (domain === null || domain === undefined || domain.length === 0) {
    return false;
  }
  return (
    domain.includes('facebook.com') ||
    domain.includes('instagram.com') ||
    domain.includes('fbcdn.net') ||
    domain.includes('cdninstagram.com')
  );
};
export const sanitizeUrl = (url: string): string => {
  try {
    const urlObj = new URL(url);
    const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'fbclid', 'igshid'];
    trackingParams.forEach((param) => urlObj.searchParams.delete(param));
    return urlObj.toString();
  } catch {
    return url;
  }
};
