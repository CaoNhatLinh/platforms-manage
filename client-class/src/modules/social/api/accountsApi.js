import { apiPath, appendPath } from './apiPath';

const ACCOUNT_GROUPS = apiPath('account-groups');
const ACCOUNTS = apiPath('accounts');

export const accountsApi = {
    ACCOUNT_GROUPS,
    ACCOUNT_GROUP: (id) => appendPath(ACCOUNT_GROUPS, id),
    ACCOUNT_GROUP_ACCOUNTS: (id) => appendPath(ACCOUNT_GROUPS, id, 'accounts'),
    ACCOUNT_GROUP_ACCOUNT: (groupId, accountId) => appendPath(ACCOUNT_GROUPS, groupId, 'accounts', accountId),

    ACCOUNTS,
    ACCOUNT: (id) => appendPath(ACCOUNTS, id),
    ACCOUNT_CONNECT_FACEBOOK: appendPath(ACCOUNTS, 'connect', 'facebook'),
    ACCOUNT_CONNECT_GOOGLE: appendPath(ACCOUNTS, 'connect', 'google'),
    ACCOUNT_CONNECT_TIKTOK: appendPath(ACCOUNTS, 'connect', 'tiktok'),
    ACCOUNT_REFRESH: (id) => appendPath(ACCOUNTS, id, 'refresh'),
    ACCOUNTS_REFRESH_AVATARS: appendPath(ACCOUNTS, 'refresh-avatars'),

    ACCOUNT_HEALTH: appendPath(ACCOUNTS, 'health'),
    ACCOUNT_HEALTH_ITEM: (id) => appendPath(ACCOUNTS, id, 'health'),
    ACCOUNT_HEALTH_REFRESH_TOKEN: (id) => appendPath(ACCOUNTS, id, 'refresh-token'),
    ACCOUNT_HEALTH_VALIDATE: appendPath(ACCOUNTS, 'validate-for-publishing'),
    ACCOUNT_HEALTH_RESOLVE: (id) => appendPath(ACCOUNTS, id, 'resolve-issue'),

    ACCOUNTS_AUTH_FACEBOOK: appendPath(ACCOUNTS, 'auth', 'facebook'),
    ACCOUNTS_AUTH_GOOGLE: appendPath(ACCOUNTS, 'auth', 'google'),
    TIKTOK_AUTH: appendPath(ACCOUNTS, 'auth', 'tiktok'),
};
