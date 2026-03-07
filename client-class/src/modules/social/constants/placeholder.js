export const PLACEHOLDER_TYPES = {
    STATIC: 'static',
    DYNAMIC: 'dynamic',
};

export const DYNAMIC_VALUE_TYPES = {
    DATE_NOW: 'date.now',
    DATE_TODAY: 'date.today',
    DATE_TOMORROW: 'date.tomorrow',
    TIME_NOW: 'time.now',
    ACCOUNT_NAME: 'account.name',
    ACCOUNT_ID: 'account.id',
    USER_NAME: 'user.name',
    RANDOM_NUMBER: 'random.number',
};

export const DYNAMIC_VALUE_DESCRIPTIONS = {
    [DYNAMIC_VALUE_TYPES.DATE_NOW]: 'Current Date (DD/MM/YYYY)',
    [DYNAMIC_VALUE_TYPES.DATE_TODAY]: 'Today (Full Format)',
    [DYNAMIC_VALUE_TYPES.DATE_TOMORROW]: 'Tomorrow',
    [DYNAMIC_VALUE_TYPES.TIME_NOW]: 'Current Time (HH:MM AM/PM)',
    [DYNAMIC_VALUE_TYPES.ACCOUNT_NAME]: 'Selected Account Name',
    [DYNAMIC_VALUE_TYPES.ACCOUNT_ID]: 'Account ID',
    [DYNAMIC_VALUE_TYPES.USER_NAME]: 'Logged-in User Name',
    [DYNAMIC_VALUE_TYPES.RANDOM_NUMBER]: 'Random Number (1-1000)'
};

export const PLACEHOLDER_SCHEMA = {
    id: 'string',
    key: 'string',
    label: 'string',
    type: 'PLACEHOLDER_TYPES',
    value: 'string',
    description: 'string',
    createdAt: 'timestamp',
    updatedAt: 'timestamp',
};
