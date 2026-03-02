/**
 * Dynamic Placeholder Resolver
 * Xử lý tính toán giá trị cho các placeholder động
 */

import { DYNAMIC_VALUE_TYPES } from '@/shared/constants/placeholder';

class DynamicResolver {
    constructor() {
        // Cache list values cho O(1)/O(N) check nhanh hơn (Rule 7)
        this._availableTypes = Object.values(DYNAMIC_VALUE_TYPES);
    }

    /**
     * Resolve giá trị động dựa trên type
     * @param {string} dynamicType - Loại giá trị động (ví dụ: 'date.now')
     * @param {Object} context - Context data (account, user, etc.)
     * @returns {string} Giá trị đã tính toán
     */
    resolve(dynamicType, context = {}) {
        switch (dynamicType) {
            case DYNAMIC_VALUE_TYPES.DATE_NOW:
                return this.getDateNow();

            case DYNAMIC_VALUE_TYPES.DATE_TODAY:
                return this.getDateToday();

            case DYNAMIC_VALUE_TYPES.DATE_TOMORROW:
                return this.getDateTomorrow();

            case DYNAMIC_VALUE_TYPES.TIME_NOW:
                return this.getTimeNow();

            case DYNAMIC_VALUE_TYPES.ACCOUNT_NAME:
                return context.account?.name || '[Account Name]';

            case DYNAMIC_VALUE_TYPES.ACCOUNT_ID:
                return context.account?.id || '[Account ID]';

            case DYNAMIC_VALUE_TYPES.USER_NAME:
                return context.user?.name || context.user?.email || '[User Name]';

            case DYNAMIC_VALUE_TYPES.RANDOM_NUMBER:
                return this.getRandomNumber();

            default:
                return `[${dynamicType}]`;
        }
    }

    /**
     * Lấy ngày hiện tại (DD/MM/YYYY)
     */
    getDateNow() {
        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = now.getFullYear();
        return `${day}/${month}/${year}`;
    }

    /**
     * Lấy ngày hôm nay (định dạng đầy đủ)
     */
    getDateToday() {
        return new Date().toLocaleDateString('vi-VN', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    /**
     * Lấy ngày mai
     */
    getDateTomorrow() {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        return tomorrow.toLocaleDateString('vi-VN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    /**
     * Lấy giờ hiện tại
     */
    getTimeNow() {
        return new Date().toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
    }

    /**
     * Tạo số ngẫu nhiên
     */
    getRandomNumber() {
        return String(Math.floor(Math.random() * 1000) + 1);
    }

    /**
     * Kiểm tra xem một string có phải là dynamic type không
     */
    isDynamicType(value) {
        return this._availableTypes.includes(value);
    }

    /**
     * Lấy danh sách tất cả dynamic types có sẵn
     */
    getAvailableTypes() {
        return this._availableTypes;
    }
}

// Singleton instance
export const dynamicResolver = new DynamicResolver();
export default dynamicResolver;
