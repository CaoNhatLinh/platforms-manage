import { apiClient } from './authService';
import { ACCOUNT_STATUS } from '../constants/accountStatus';
import { API } from '../api';

const ACTION_REQUIRED_STATUSES = [
    ACCOUNT_STATUS.DISCONNECTED,
    ACCOUNT_STATUS.EXPIRED,
    ACCOUNT_STATUS.RECONNECT_REQUIRED
];

const requiresUserAction = (status) => ACTION_REQUIRED_STATUSES.includes(status);

const isWarningStatus = (status) => status === ACCOUNT_STATUS.WARNING;

const isHealthy = (status) => status === ACCOUNT_STATUS.CONNECTED || !status;

class AccountHealthService {
    async checkAllHealth() {
        const response = await apiClient.get(API.ACCOUNT_HEALTH);
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    async checkAccountHealth(accountId) {
        const response = await apiClient.get(API.ACCOUNT_HEALTH_ITEM(accountId));
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    async refreshToken(accountId) {
        const response = await apiClient.post(API.ACCOUNT_HEALTH_REFRESH_TOKEN(accountId));
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    async validateForPublishing(accountIds) {
        const response = await apiClient.post(API.ACCOUNT_HEALTH_VALIDATE, {
            accountIds
        });
        return {
            success: response.data.success,
            data: response.data.data,
            message: response.data.message
        };
    }

    async resolveIssue(accountId, action) {
        await apiClient.post(API.ACCOUNT_HEALTH_RESOLVE(accountId), { action });
    }

    getAccountsWithIssues(accounts) {
        return accounts.filter(account =>
            account.healthStatus &&
            account.healthStatus !== AccountStatus.CONNECTED
        );
    }

    getCriticalAccounts(accounts) {
        return accounts.filter(account =>
            requiresUserAction(account.healthStatus)
        );
    }

    getWarningAccounts(accounts) {
        return accounts.filter(account =>
            isWarningStatus(account.healthStatus)
        );
    }

    groupByStatus(accounts) {
        return {
            healthy: accounts.filter(a => isHealthy(a.healthStatus)),
            warning: accounts.filter(a => isWarningStatus(a.healthStatus)),
            critical: accounts.filter(a => requiresUserAction(a.healthStatus))
        };
    }

    getPrimaryIssue(account) {
        if (!account.healthIssues || account.healthIssues.length === 0) {
            return null;
        }
        return account.healthIssues.find(issue => !issue.resolvedAt) || null;
    }

    getActionLabel(status) {
        switch (status) {
            case ACCOUNT_STATUS.DISCONNECTED:
                return 'Xem chi tiết';
            case ACCOUNT_STATUS.EXPIRED:
            case ACCOUNT_STATUS.RECONNECT_REQUIRED:
                return 'Kết nối lại';
            case ACCOUNT_STATUS.WARNING:
                return 'Kiểm tra';
            default:
                return null;
        }
    }

    getStatusMessage(status) {
        switch (status) {
            case ACCOUNT_STATUS.CONNECTED:
                return 'Tài khoản hoạt động bình thường';
            case ACCOUNT_STATUS.WARNING:
                return 'Có vấn đề cần kiểm tra';
            case ACCOUNT_STATUS.DISCONNECTED:
                return 'Tài khoản đã bị ngắt kết nối';
            case ACCOUNT_STATUS.EXPIRED:
                return 'Token đã hết hạn';
            case ACCOUNT_STATUS.RECONNECT_REQUIRED:
                return 'Cần kết nối lại tài khoản';
            default:
                return 'Trạng thái không xác định';
        }
    }
}

const accountHealthService = new AccountHealthService();

export {
    ACCOUNT_STATUS,
    requiresUserAction,
    isWarningStatus,
    isHealthy,
    AccountHealthService,
    accountHealthService,
};

export default accountHealthService;
