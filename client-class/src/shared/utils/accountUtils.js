/**
 * accountUtils.js
 *
 * Centralised utilities for social-account data.
 * ─────────────────────────────────────────────────────────────────────────────
 * AVATAR RESOLUTION STRATEGY (mirrors server-side avatar.helper.ts)
 *
 *  • facebook_page / facebook  → Graph API redirect URL — permanent, never expires
 *  • instagram_business / instagram → stored CDN URL (expires; no stable unauthenticated alternative)
 *  • tiktok                    → stored CDN URL (expires; no stable alternative)
 *  • google / youtube          → stored CDN URL (generally stable)
 *  • <new platform>            → add a case in resolveAccountAvatar below — no other file needs updating
 *
 * Usage:
 *   import { resolveAccountAvatar, resolveAccountName } from '@/shared/utils/accountUtils';
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** Unversioned FB Graph URL — works without an access token for public pages */
const FB_GRAPH = 'https://graph.facebook.com';

/** Common stored-URL field fallback chain (any adapter may use any of these) */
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

/**
 * Resolve the best-available avatar URL for an account-like object.
 *
 * Mirrors server-side avatar.helper.ts getStableAvatarUrl():
 *  • facebook_page / facebook  → permanent Graph API picture redirect (no token needed)
 *  • instagram_business        → stored CDN URL (expires; no stable alternative)
 *  • tiktok / google / youtube → stored CDN URL
 *  • <new platform>            → add a case below — nothing else needs changing
 *
 * @param {object|null|undefined} account
 * @returns {string|null}
 */
export const resolveAccountAvatar = (account) => {
    if (!account) return null;

    const provider = (account.provider || account.platform || '').toLowerCase();
    const providerId = account.providerId || account.id || account.internalId || '';

    // ── Facebook Pages ───────────────────────────────────────────────────────
    // Unversioned endpoint redirects to CDN without requiring an access token.
    if ((provider === 'facebook_page' || provider === 'facebook') && providerId) {
        return `${FB_GRAPH}/${providerId}/picture?type=square&width=200&height=200`;
    }

    // ── All other platforms (Instagram, TikTok, Google …) ────────────────────
    // The server stores the best available URL in avatar / avatarUrl.
    // Instagram CDN URLs expire but there is no unauthenticated stable alternative.
    return storedAvatar(account);
};

/**
 * Resolve the best-available display name for an account-like object.
 *
 * @param {object|null|undefined} account
 * @param {string} [fallback='Unknown Account']
 * @returns {string}
 */
export const resolveAccountName = (account, fallback = 'Unknown Account') => {
    if (!account) return fallback;
    return (
        account.name ||
        account.displayName ||
        account.username ||
        account.pageName ||
        fallback
    );
};

/**
 * Resolve account info from a post object.
 * Looks at: post.account → post.accounts[0] → post.pageName / pageId
 *
 * @param {object} post
 * @param {Array}  [stateAccounts=[]]  – live accounts from component state
 * @returns {{ name: string, avatar: string|null, provider: string, providerId: string }}
 */
export const resolvePostAccount = (post, stateAccounts = []) => {
    if (!post) return { name: 'Unknown', avatar: null, provider: '', providerId: '' };

    // Helper: try to cross-reference against live state accounts for fresh data
    const crossRef = (id) => {
        if (!id || !stateAccounts.length) return null;
        return stateAccounts.find(
            (a) => String(a.id) === String(id) || String(a.providerId) === String(id)
        ) || null;
    };

    // 1. Embedded accounts array (local posts from DB)
    if (Array.isArray(post.accounts) && post.accounts.length > 0) {
        const embedded = post.accounts[0];
        const embeddedId = embedded.internalId || embedded.id || embedded.providerId;
        const source = crossRef(embeddedId) || crossRef(embedded.providerId) || embedded;
        return {
            id: source.id || embedded.internalId,
            name: resolveAccountName(source),
            avatar: resolveAccountAvatar(source),
            provider: source.provider || source.platform || embedded.platform || '',
            providerId: source.providerId || embedded.providerId || '',
        };
    }

    // 2. Singular post.account (published posts from platform API)
    if (post.account && (post.account.name || post.account.providerId)) {
        const acc = post.account;
        const stateMatch = crossRef(acc.providerId) || crossRef(acc.internalId);
        const source = stateMatch || acc;
        // Server sends `platform` field (PostAccountDTO.platform). Fall back to
        // post.platform so the client can still build the stable Graph API URL.
        const resolvedProvider =
            source.provider || source.platform || acc.platform || post.platform || '';
        return {
            id: source.id || acc.internalId,
            name: resolveAccountName(source),
            avatar: resolveAccountAvatar({ ...source, provider: resolvedProvider }),
            provider: resolvedProvider,
            providerId: source.providerId || acc.providerId || '',
        };
    }

    // 3. Facebook page info embedded in post
    if (post.pageName || post.pageId) {
        const fbMatch = stateAccounts.find(
            (a) =>
                (a.provider === 'facebook_page' || a.provider === 'facebook') &&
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
    }

    // 4. Match by accountId / targetAccountIds
    const accountId =
        post.accountId || post.account?.id ||
        (post.targetAccountIds?.length > 0 ? post.targetAccountIds[0] : null);
    if (accountId) {
        const match = stateAccounts.find((a) => String(a.id) === String(accountId));
        if (match) {
            return {
                id: match.id,
                name: resolveAccountName(match),
                avatar: resolveAccountAvatar(match),
                provider: match.provider,
                providerId: match.providerId,
            };
        }
    }

    // 5. Last-resort: raw fields on post itself
    return {
        id: post.accountId || '',
        name: post.accountName || 'Unknown Account',
        avatar: resolveAccountAvatar(post.account || {}),
        provider: post.platform || '',
        providerId: '',
    };
};
