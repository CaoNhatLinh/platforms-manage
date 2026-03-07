import { DYNAMIC_VALUE_TYPES } from '../constants/placeholder';

const RANDOM_NUMBER_MAX = 1000;

class DynamicResolver {
    constructor() {
        this._availableTypes = Object.values(DYNAMIC_VALUE_TYPES);
    }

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

    getDateNow() {
        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = now.getFullYear();
        return `${day}/${month}/${year}`;
    }

    getDateToday() {
        return new Date().toLocaleDateString('vi-VN', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    getDateTomorrow() {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        return tomorrow.toLocaleDateString('vi-VN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    getTimeNow() {
        return new Date().toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
    }

    getRandomNumber() {
        return String(Math.floor(Math.random() * RANDOM_NUMBER_MAX) + 1);
    }

    isDynamicType(value) {
        return this._availableTypes.includes(value);
    }

    getAvailableTypes() {
        return this._availableTypes;
    }
}

export const dynamicResolver = new DynamicResolver();
export default dynamicResolver;
