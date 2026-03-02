/**
 * Account Health Service
 * 
 * Client-side service to manage account health checking
 */
import { apiClient } from '@/modules/social/features/auth/services/authService';

/**
 * Account Status constants
 */
export const AccountStatus = {
    CONNECTED: 'CONNECTED',
    WARNING: 'WARNING',
    DISCONNECTED: 'DISCONNECTED',
    EXPIRED: 'EXPIRED',
    RECONNECT_REQUIRED: 'RECONNECT_REQUIRED'
};

/**
 * Check if status requires user action
 */
export const requiresUserAction = (status) => {
    return [
        AccountStatus.DISCONNECTED,
        AccountStatus.EXPIRED,
        AccountStatus.RECONNECT_REQUIRED
    ].includes(status);
};

/**
 * Check if status is a warning
 */
export const isWarningStatus = (status) => {
    return status === AccountStatus.WARNING;
};

/**
 * Check if account is healthy
 */
export const isHealthy = (status) => {
    return status === AccountStatus.CONNECTED || !status;
};

/**
 * Account Health Service Class
 */
class AccountHealthService {
    /**
     * Check health của tất cả accounts
     * @returns {Promise<HealthCheckSummary>}
     */
    async checkAllHealth() {
        const response = await apiClient.get('/api/accounts/health');
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    /**
     * Check health của một account
     * @param {string} accountId 
     * @returns {Promise<HealthCheckResult>}
     */
    async checkAccountHealth(accountId) {
        const response = await apiClient.get(`/api/accounts/${accountId}/health`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    /**
     * Refresh token cho account
     * @param {string} accountId 
     * @returns {Promise<{success: boolean, error?: string}>}
     */
    async refreshToken(accountId) {
        const response = await apiClient.post(`/api/accounts/${accountId}/refresh-token`);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    /**
     * Validate accounts for bulk publishing (pre-flight check)
     * @param {string[]} accountIds - Array of account IDs to validate
     * @returns {Promise<{valid: Array, invalid: Array, needsConfirmation: boolean}>}
     */
    async validateForPublishing(accountIds) {
        const response = await apiClient.post('/api/accounts/validate-for-publishing', {
            accountIds
        });
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    /**
     * Resolve issue cho account
     * @param {string} accountId 
     * @param {'retry' | 'dismiss'} action 
     * @returns {Promise<void>}
     */
    async resolveIssue(accountId, action) {
        await apiClient.post(`/api/accounts/${accountId}/resolve-issue`, { action });
    }

    /**
     * Get accounts với issues
     * @param {Array} accounts 
     * @returns {Array}
     */
    getAccountsWithIssues(accounts) {
        return accounts.filter(account =>
            account.healthStatus &&
            account.healthStatus !== AccountStatus.CONNECTED
        );
    }

    /**
     * Get critical accounts (need immediate action)
     * @param {Array} accounts 
     * @returns {Array}
     */
    getCriticalAccounts(accounts) {
        return accounts.filter(account =>
            requiresUserAction(account.healthStatus)
        );
    }

    /**
     * Get warning accounts
     * @param {Array} accounts 
     * @returns {Array}
     */
    getWarningAccounts(accounts) {
        return accounts.filter(account =>
            isWarningStatus(account.healthStatus)
        );
    }

    /**
     * Group accounts by status
     * @param {Array} accounts 
     * @returns {Object}
     */
    groupByStatus(accounts) {
        return {
            healthy: accounts.filter(a => isHealthy(a.healthStatus)),
            warning: accounts.filter(a => isWarningStatus(a.healthStatus)),
            critical: accounts.filter(a => requiresUserAction(a.healthStatus))
        };
    }

    /**
     * Get primary issue for account
     * @param {Object} account 
     * @returns {Object|null}
     */
    getPrimaryIssue(account) {
        if (!account.healthIssues || account.healthIssues.length === 0) {
            return null;
        }

        // Return first unresolved issue
        return account.healthIssues.find(issue => !issue.resolvedAt) || null;
    }

    /**
     * Get action label for status
     * @param {string} status 
     * @returns {string}
     */
    getActionLabel(status) {
        switch (status) {
            case AccountStatus.DISCONNECTED:
                return 'Xem chi tiết';
            case AccountStatus.EXPIRED:
            case AccountStatus.RECONNECT_REQUIRED:
                return 'Kết nối lại';
            case AccountStatus.WARNING:
                return 'Kiểm tra';
            default:
                return null;
        }
    }

    /**
     * Get status message
     * @param {string} status 
     * @returns {string}
     */
    getStatusMessage(status) {
        switch (status) {
            case AccountStatus.CONNECTED:
                return 'Tài khoản hoạt động bình thường';
            case AccountStatus.WARNING:
                return 'Có vấn đề cần kiểm tra';
            case AccountStatus.DISCONNECTED:
                return 'Tài khoản đã bị ngắt kết nối';
            case AccountStatus.EXPIRED:
                return 'Token đã hết hạn';
            case AccountStatus.RECONNECT_REQUIRED:
                return 'Cần kết nối lại tài khoản';
            default:
                return 'Trạng thái không xác định';
        }
    }
}

export const accountHealthService = new AccountHealthService();

export { AccountHealthService };

export default accountHealthService;
