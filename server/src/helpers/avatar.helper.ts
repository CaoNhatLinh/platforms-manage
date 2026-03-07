

import { META_GRAPH_API, TIKTOK_API } from '@constants';
import axios from 'axios';

const FB_GRAPH = META_GRAPH_API.RAW_BASE_URL;
const FB_GRAPH_VERSIONED = META_GRAPH_API.BASE_URL;
const TIKTOK_USER_URL = TIKTOK_API.USER_INFO_URL;
const AVATAR_STALE_MS = 6 * 60 * 60 * 1000; // 6 hours

export interface AccountWithAvatar {
  provider: string;
  providerId: string;
  accessToken: string;
  avatar?: string;
  name?: string;
}

export const getStableAvatarUrl = (
  provider: string,
  providerId: string,
  storedAvatar?: string,
): string => {
  if (provider === 'facebook_page' && providerId) {
    return `${FB_GRAPH}/${providerId}/picture?type=square&width=200&height=200`;
  }
  return storedAvatar || '';
};

export const enrichAccountsWithStableAvatars = <
  T extends { provider: string; providerId: string; avatar?: string },
>(
  accounts: T[],
): T[] => {
  return accounts.map((account) => ({
    ...account,
    avatar: getStableAvatarUrl(account.provider, account.providerId, account.avatar),
  }));
};

export const fetchFreshAvatar = async (
  provider: string,
  providerId: string,
  accessToken: string,
): Promise<string | null> => {
  try {
    if (provider === 'facebook_page') {
      return `${FB_GRAPH}/${providerId}/picture?type=square&width=200&height=200`;
    }

    if (provider === 'instagram_business') {
      const res = await axios.get(`${FB_GRAPH_VERSIONED}/${providerId}`, {
        params: { fields: 'profile_picture_url', access_token: accessToken },
        timeout: 8000,
      });
      return res.data?.profile_picture_url || null;
    }

    if (provider === 'tiktok_business' || provider === 'tiktok') {
      const res = await axios.get(TIKTOK_USER_URL, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: { fields: 'open_id,display_name,avatar_url' },
        timeout: 8000,
      });
      return res.data?.data?.user?.avatar_url || null;
    }
    return null;
  } catch {
    return null;
  }
};
export const isAvatarStale = (account: {
  provider: string;
  avatar?: string;
  updatedAt?: Date;
}): boolean => {
  if (account.provider === 'facebook_page') return false; // permanent URL
  if (!account.avatar) return true; // no avatar stored at all
  if (account.updatedAt) {
    const age = Date.now() - new Date(account.updatedAt).getTime();
    return age > AVATAR_STALE_MS;
  }
  return true;
};

export interface AvatarUpdateSink {
  updateAvatar(id: string, avatarUrl: string): Promise<void>;
}

export const enrichAccountsWithFreshAvatars = async <
  T extends {
    id?: string;
    provider: string;
    providerId: string;
    accessToken: string;
    avatar?: string;
    updatedAt?: Date;
  },
>(
  accounts: T[],
  repository?: AvatarUpdateSink,
): Promise<T[]> => {
  const enriched = enrichAccountsWithStableAvatars(accounts);
  const staleAccounts = enriched.filter(
    (a) =>
      isAvatarStale(a) &&
      (a.provider === 'instagram_business' ||
        a.provider === 'tiktok_business' ||
        a.provider === 'tiktok'),
  );

  if (staleAccounts.length === 0) return enriched;
  const CONCURRENCY = 5;
  const refreshResults = new Map<string, string>();

  for (let i = 0; i < staleAccounts.length; i += CONCURRENCY) {
    const batch = staleAccounts.slice(i, i + CONCURRENCY);
    const results = await Promise.allSettled(
      batch.map(async (acc) => {
        const fresh = await fetchFreshAvatar(acc.provider, acc.providerId, acc.accessToken);
        if (fresh && acc.id) {
          refreshResults.set(acc.id, fresh);
        }
      }),
    );
    void results;
  }
  const finalAccounts = enriched.map((acc) => {
    if (acc.id && refreshResults.has(acc.id)) {
      return { ...acc, avatar: refreshResults.get(acc.id)! };
    }
    return acc;
  });
  if (repository && refreshResults.size > 0) {
    setImmediate(() => {
      for (const [id, url] of refreshResults) {
        repository.updateAvatar(id, url).catch(() => {
          /* silent */
        });
      }
    });
  }

  return finalAccounts;
};
export const refreshSingleAccountAvatar = async <
  T extends {
    id?: string;
    provider: string;
    providerId: string;
    accessToken: string;
    avatar?: string;
  },
>(
  account: T,
  repository?: AvatarUpdateSink,
): Promise<string> => {
  if (account.provider === 'facebook_page') {
    return getStableAvatarUrl(account.provider, account.providerId);
  }

  const fresh = await fetchFreshAvatar(account.provider, account.providerId, account.accessToken);
  const url = fresh || account.avatar || '';

  if (fresh && account.id && repository) {
    await repository.updateAvatar(account.id, fresh);
  }

  return url;
};
