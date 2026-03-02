/**
 * Account Status Constants
 * 
 * Tách ra file riêng để tránh Fast Refresh warning
 */

export const AccountStatus = {
    CONNECTED: 'CONNECTED',
    WARNING: 'WARNING',
    DISCONNECTED: 'DISCONNECTED',
    EXPIRED: 'EXPIRED',
    RECONNECT_REQUIRED: 'RECONNECT_REQUIRED'
};

/**
 * Status config mapping
 */
export const STATUS_CONFIG = {
    [AccountStatus.CONNECTED]: {
        label: 'Kết nối',
        color: 'green',
        bgColor: 'bg-green-100',
        textColor: 'text-green-700',
        borderColor: 'border-green-200',
    },
    [AccountStatus.WARNING]: {
        label: 'Cảnh báo',
        color: 'yellow',
        bgColor: 'bg-yellow-100',
        textColor: 'text-yellow-700',
        borderColor: 'border-yellow-200',
    },
    [AccountStatus.DISCONNECTED]: {
        label: 'Đã ngắt',
        color: 'red',
        bgColor: 'bg-red-100',
        textColor: 'text-red-700',
        borderColor: 'border-red-200',
    },
    [AccountStatus.EXPIRED]: {
        label: 'Hết hạn',
        color: 'orange',
        bgColor: 'bg-orange-100',
        textColor: 'text-orange-700',
        borderColor: 'border-orange-200',
    },
    [AccountStatus.RECONNECT_REQUIRED]: {
        label: 'Cần kết nối lại',
        color: 'purple',
        bgColor: 'bg-purple-100',
        textColor: 'text-purple-700',
        borderColor: 'border-purple-200',
    }
};

/**
 * Get status config with fallback
 */
export const getStatusConfig = (status) => {
    return STATUS_CONFIG[status] || STATUS_CONFIG[AccountStatus.CONNECTED];
};
