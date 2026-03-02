/**
 * Placeholder Type Constants
 * Định nghĩa các loại placeholder trong hệ thống
 */

export const PLACEHOLDER_TYPES = {
    STATIC: 'static',      // Giá trị cố định do người dùng nhập
    DYNAMIC: 'dynamic'     // Giá trị tính toán runtime
};

/**
 * Dynamic Value Types
 * Các loại giá trị động được hỗ trợ
 */
export const DYNAMIC_VALUE_TYPES = {
    DATE_NOW: 'date.now',           // Ngày hiện tại
    DATE_TODAY: 'date.today',       // Ngày hôm nay (formatted)
    DATE_TOMORROW: 'date.tomorrow', // Ngày mai
    TIME_NOW: 'time.now',           // Giờ hiện tại
    ACCOUNT_NAME: 'account.name',   // Tên account đang chọn
    ACCOUNT_ID: 'account.id',       // ID account
    USER_NAME: 'user.name',         // Tên người dùng
    RANDOM_NUMBER: 'random.number'  // Số ngẫu nhiên
};

/**
 * Dynamic Value Descriptions
 * Description for each dynamic value type
 */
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

/**
 * Placeholder Schema
 * Cấu trúc chuẩn của một placeholder
 */
export const PLACEHOLDER_SCHEMA = {
    // ID duy nhất (auto-generated)
    id: 'string',

    // Key placeholder (ví dụ: "brand.name", "promo.code")
    key: 'string',

    // Nhãn hiển thị
    label: 'string',

    // Loại: static | dynamic
    type: 'PLACEHOLDER_TYPES',

    // Giá trị:
    // - Nếu type = static: giá trị cố định
    // - Nếu type = dynamic: tên công thức (ví dụ: "date.now")
    value: 'string',

    // Description (optional)
    description: 'string',

    // Metadata
    createdAt: 'timestamp',
    updatedAt: 'timestamp'
};
