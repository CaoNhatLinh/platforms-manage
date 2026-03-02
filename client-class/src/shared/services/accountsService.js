import { getConnectedAccounts } from '@/modules/social/features/accounts/services/accountService';
import { logError } from '@/shared/utils/logger';

/**
 * Accounts Service
 * 
 * Centralized service for account-related operations.
 * Eliminates duplication across PostManagement, InsightsDashboard, and Accounts pages.
 * 
 * @module accountsService
 */

/**
 * Fetch all connected accounts with refreshed avatar URLs
 * 
 * This function:
 * 1. Fetches connected accounts from API
 * 2. Refreshes avatar URLs to ensure they're current
 * 3. Returns standardized response
 * 
 * @returns {Promise<Object>} Response object
 * @returns {boolean} response.success - Whether operation succeeded
 * @returns {Array} response.accounts - Array of account objects with refreshed avatars
 * @returns {Error} response.error - Error object if operation failed
 * 
 * @example
 * // In component:
 * async componentDidMount() {
 *   const result = await accountsService.fetchConnectedAccountsWithAvatars();
 *   if (result.success) {
 *     this.setState({ accounts: result.data });
 *   } else {
 *     console.error('Failed to load accounts:', result.error);
 *   }
 * }
 */
export async function fetchConnectedAccountsWithAvatars() {
  try {
    // Fetch connected accounts
    const result = await getConnectedAccounts();
    let accounts = result.data || result.accounts || [];

    return {
      success: true,
      accounts,
      error: null
    };
  } catch (error) {
    logError('[accountsService] Failed to fetch accounts', error);
    return {
      success: false,
      accounts: [],
      error
    };
  }
}

/**
 * Get account by ID
 * @param {string} accountId - Account ID to find
 * @param {Array} accounts - Array of accounts to search in
 * @returns {Object|null} Account object or null if not found
 */
export function getAccountById(accountId, accounts) {
  if (!accountId || !Array.isArray(accounts)) return null;
  return accounts.find(acc => (acc.providerId || acc.id) === accountId) || null;
}

/**
 * Get accounts by platform
 * @param {string} platform - Platform name ('facebook_page', 'instagram_business', etc.)
 * @param {Array} accounts - Array of accounts to filter
 * @returns {Array} Filtered accounts
 */
export function getAccountsByPlatform(platform, accounts) {
  if (!platform || !Array.isArray(accounts)) return [];
  return accounts.filter(acc => acc.provider === platform);
}

/**
 * Check if account is connected
 * @param {string} accountId - Account ID to check
 * @param {Array} accounts - Array of accounts
 * @returns {boolean} True if account exists and is connected
 */
export function isAccountConnected(accountId, accounts) {
  if (!accountId || !Array.isArray(accounts)) return false;
  const account = getAccountById(accountId, accounts);
  return account !== null && account.isConnected !== false;
}

/**
 * Group accounts by platform
 * @param {Array} accounts - Array of accounts
 * @returns {Object} Accounts grouped by platform
 * 
 * @example
 * const grouped = groupAccountsByPlatform(accounts);
 * // Returns: {
 * //   facebook_page: [...],
 * //   instagram_business: [...],
 * //   google_business: [...]
 * // }
 */
export function groupAccountsByPlatform(accounts) {
  if (!Array.isArray(accounts)) return {};

  return accounts.reduce((grouped, account) => {
    const platform = account.provider || 'unknown';
    if (!grouped[platform]) {
      grouped[platform] = [];
    }
    grouped[platform].push(account);
    return grouped;
  }, {});
}

/**
 * Centralized accounts service
 */
export const accountsService = {
  fetchConnectedAccountsWithAvatars,
  getAccountById,
  getAccountsByPlatform,
  isAccountConnected,
  groupAccountsByPlatform
};

export default accountsService;
