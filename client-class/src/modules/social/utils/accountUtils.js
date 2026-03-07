const FB_GRAPH_URL = 'https://graph.facebook.com';
const AVATAR_SIZE = 200;
const DEFAULT_ACCOUNT_NAME = 'Unknown Account';
const DEFAULT_UNKNOWN = 'Unknown';

const isFacebookProvider = (provider) =>
    provider === 'facebook_page' || provider === 'facebook';

const resolveProvider = (account) =>
    (account.provider || account.platform || '').toLowerCase();

const resolveProviderId = (account) =>
    account.providerId || account.id || account.internalId || '';

const storedAvatar = (account) =>
    account.avatar ||
    account.avatarUrl ||
    account.profile_picture_url ||
    account.profilePicture ||
    account.picture ||
    account.photo ||
    account.profile_picture ||
    account.avatar_url ||
    null;

const buildFacebookAvatarUrl = (providerId) =>
    `${FB_GRAPH_URL}/${providerId}/picture?type=square&width=${AVATAR_SIZE}&height=${AVATAR_SIZE}`;

const findAccountById = (stateAccounts, id) => {
    if (!id || !stateAccounts.length) return null;
    return (
        stateAccounts.find(
            (a) => String(a.id) === String(id) || String(a.providerId) === String(id)
        ) || null
    );
};

const resolveAccountAvatar = (account) => {
    if (!account) return null;

    const provider = resolveProvider(account);
    const providerId = resolveProviderId(account);

    if (isFacebookProvider(provider) && providerId) {
        return buildFacebookAvatarUrl(providerId);
    }

    return storedAvatar(account);
};

const resolveAccountName = (account, fallback = DEFAULT_ACCOUNT_NAME) => {
    if (!account) return fallback;
    return (
        account.name ||
        account.displayName ||
        account.username ||
        account.pageName ||
        fallback
    );
};

const resolveFromEmbeddedAccounts = (post, stateAccounts) => {
    if (!Array.isArray(post.accounts) || post.accounts.length === 0) return null;

    const embedded = post.accounts[0];
    const embeddedId = embedded.internalId || embedded.id || embedded.providerId;
    const source =
        findAccountById(stateAccounts, embeddedId) ||
        findAccountById(stateAccounts, embedded.providerId) ||
        embedded;

    return {
        id: source.id || embedded.internalId,
        name: resolveAccountName(source),
        avatar: resolveAccountAvatar(source),
        provider: source.provider || source.platform || embedded.platform || '',
        providerId: source.providerId || embedded.providerId || '',
    };
};

const resolveFromSingularAccount = (post, stateAccounts) => {
    if (!post.account || (!post.account.name && !post.account.providerId)) return null;

    const acc = post.account;
    const stateMatch =
        findAccountById(stateAccounts, acc.providerId) ||
        findAccountById(stateAccounts, acc.internalId);
    const source = stateMatch || acc;
    const resolvedProvider =
        source.provider || source.platform || acc.platform || post.platform || '';

    return {
        id: source.id || acc.internalId,
        name: resolveAccountName(source),
        avatar: resolveAccountAvatar({ ...source, provider: resolvedProvider }),
        provider: resolvedProvider,
        providerId: source.providerId || acc.providerId || '',
    };
};

const resolveFromFacebookPage = (post, stateAccounts) => {
    if (!post.pageName && !post.pageId) return null;

    const fbMatch = stateAccounts.find(
        (a) =>
            isFacebookProvider(a.provider) &&
            (a.name === post.pageName || a.pageId === post.pageId || a.id === post.pageId)
    );

    if (fbMatch) {
        return {
            id: fbMatch.id,
            name: fbMatch.name,
            avatar: resolveAccountAvatar(fbMatch),
            provider: fbMatch.provider,
            providerId: fbMatch.providerId,
        };
    }

    const inferredId = post.pageId || post.providerId || '';
    return {
        id: inferredId,
        name: post.pageName || 'Facebook Page',
        avatar: resolveAccountAvatar({ provider: 'facebook_page', providerId: inferredId }),
        provider: 'facebook_page',
        providerId: inferredId,
    };
};

const resolveFromAccountId = (post, stateAccounts) => {
    const accountId =
        post.accountId ||
        post.account?.id ||
        (post.targetAccountIds?.length > 0 ? post.targetAccountIds[0] : null);

    if (!accountId) return null;

    const match = stateAccounts.find((a) => String(a.id) === String(accountId));
    if (!match) return null;

    return {
        id: match.id,
        name: resolveAccountName(match),
        avatar: resolveAccountAvatar(match),
        provider: match.provider,
        providerId: match.providerId,
    };
};

const resolvePostAccount = (post, stateAccounts = []) => {
    if (!post) {
        return { name: DEFAULT_UNKNOWN, avatar: null, provider: '', providerId: '' };
    }

    return (
        resolveFromEmbeddedAccounts(post, stateAccounts) ||
        resolveFromSingularAccount(post, stateAccounts) ||
        resolveFromFacebookPage(post, stateAccounts) ||
        resolveFromAccountId(post, stateAccounts) || {
            id: post.accountId || '',
            name: post.accountName || DEFAULT_ACCOUNT_NAME,
            avatar: resolveAccountAvatar(post.account || {}),
            provider: post.platform || '',
            providerId: '',
        }
    );
};

export { resolveAccountAvatar, resolveAccountName, resolvePostAccount };

/**
 * Find account by ID from array (matches by providerId or id).
 */
export const getAccountById = (accountId, accounts) => {
    if (!accountId || !Array.isArray(accounts)) return null;
    return accounts.find(acc => (acc.providerId || acc.id) === accountId) || null;
};

/**
 * Filter accounts by platform provider name.
 */
export const getAccountsByPlatform = (platform, accounts) => {
    if (!platform || !Array.isArray(accounts)) return [];
    return accounts.filter(acc => acc.provider === platform);
};

/**
 * Check if a specific account is connected.
 */
export const isAccountConnected = (accountId, accounts) => {
    if (!accountId || !Array.isArray(accounts)) return false;
    const account = getAccountById(accountId, accounts);
    return account !== null && account.isConnected !== false;
};

/**
 * Group accounts by their platform provider.
 * @returns {Object<string, Array>}
 */
export const groupAccountsByPlatform = (accounts) => {
    if (!Array.isArray(accounts)) return {};
    return accounts.reduce((grouped, account) => {
        const platform = account.provider || 'unknown';
        if (!grouped[platform]) grouped[platform] = [];
        grouped[platform].push(account);
        return grouped;
    }, {});
};
