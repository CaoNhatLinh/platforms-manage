import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
export function cn(...inputs) {
    return twMerge(clsx(inputs));
}
export const isNotEmpty = (value) => {
    return !!value && value.trim().length > 0;
};
export const getUserDisplayName = (user) => {
    if (!user) return 'Guest';
    if (user.displayName) return user.displayName;
    return 'Guest';
};
export const getUserEmail = (user) => {
    if (!user) return 'N/A';
    if (user.email) return user.email;
    return 'N/A';
};
export const logError = (context, error) => {
    if (import.meta.env.DEV) {
        console.error(`[${context}]:`, error);
    }
};
export const logInfo = (context, data) => {
    if (import.meta.env.DEV) {
        }
};
