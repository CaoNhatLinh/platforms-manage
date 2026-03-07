export const ACCOUNT_STATUS = {
    CONNECTED: 'CONNECTED',
    WARNING: 'WARNING',
    DISCONNECTED: 'DISCONNECTED',
    EXPIRED: 'EXPIRED',
    RECONNECT_REQUIRED: 'RECONNECT_REQUIRED'
};

export const STATUS_CONFIG = {
    [ACCOUNT_STATUS.CONNECTED]: {
        label: 'Kết nối',
        color: 'green',
        bgColor: 'bg-green-100',
        textColor: 'text-green-700',
        borderColor: 'border-green-200',
    },
    [ACCOUNT_STATUS.WARNING]: {
        label: 'Cảnh báo',
        color: 'yellow',
        bgColor: 'bg-yellow-100',
        textColor: 'text-yellow-700',
        borderColor: 'border-yellow-200',
    },
    [ACCOUNT_STATUS.DISCONNECTED]: {
        label: 'Đã ngắt',
        color: 'red',
        bgColor: 'bg-red-100',
        textColor: 'text-red-700',
        borderColor: 'border-red-200',
    },
    [ACCOUNT_STATUS.EXPIRED]: {
        label: 'Hết hạn',
        color: 'orange',
        bgColor: 'bg-orange-100',
        textColor: 'text-orange-700',
        borderColor: 'border-orange-200',
    },
    [ACCOUNT_STATUS.RECONNECT_REQUIRED]: {
        label: 'Cần kết nối lại',
        color: 'purple',
        bgColor: 'bg-purple-100',
        textColor: 'text-purple-700',
        borderColor: 'border-purple-200',
    }
};

export const getStatusConfig = (status) => {
    return STATUS_CONFIG[status] || STATUS_CONFIG[ACCOUNT_STATUS.CONNECTED];
};
