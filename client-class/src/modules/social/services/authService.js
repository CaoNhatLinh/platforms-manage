import {
    getRedirectResult,
    onAuthStateChanged,
    signInWithPopup,
    signInWithRedirect,
    signOut,
} from 'firebase/auth';

import { auth, googleProvider } from '../../../core/firebase';
import { httpClient as apiClient } from '../api/httpClient';
import { logError } from '../utils/logger';
import { API } from '../api';

export { apiClient };

const SIGNOUT_DELAY_MS = 500;

const AUTH_ERROR_MAP = {
    'auth/popup-closed-by-user': { message: 'Login cancelled. Please try again.', code: 'POPUP_CLOSED' },
    'auth/popup-blocked': { message: 'Popup blocked. Please allow popups for this site.', code: 'POPUP_BLOCKED' },
    'auth/cancelled-popup-request': { message: 'Login cancelled. Please try again.', code: 'POPUP_CANCELLED' },
    'auth/network-request-failed': { message: 'Network error. Please check your connection.', code: 'NETWORK_ERROR' },
    'auth/unauthorized-domain': { message: 'Domain not authorized in Firebase Console.', code: 'UNAUTHORIZED_DOMAIN' },
};

export const checkAuthentication = () => {
    return new Promise((resolve) => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            unsubscribe();
            if (!user) {
                resolve(null);
                return;
            }
            const token = await user.getIdToken();
            try {
                await apiClient.get(API.AUTH_VERIFY);
            } catch (error) {
                logError('Failed to sync user with server', error);
            }
            resolve({
                uid: user.uid,
                email: user.email,
                displayName: user.displayName,
                photoURL: user.photoURL,
                accessToken: token,
            });
        });
    });
};

export const loginWithGoogle = async (useRedirect = false) => {
    try {
        if (window.__firebasePopupOpen) {
            throw new Error('Another login is in progress');
        }
        window.__firebasePopupOpen = true;

        if (auth.currentUser) {
            await signOut(auth);
            await new Promise(resolve => setTimeout(resolve, SIGNOUT_DELAY_MS));
        }

        if (useRedirect) {
            await signInWithRedirect(auth, googleProvider);
            return null;
        }

        const testPopup = window.open('', '_blank', 'width=1,height=1');
        if (testPopup) {
            testPopup.close();
        } else {
            throw new Error('POPUP_BLOCKED_BY_BROWSER');
        }

        const result = await signInWithPopup(auth, googleProvider);
        const user = result.user;
        const token = await user.getIdToken();

        apiClient.get(API.AUTH_VERIFY).catch(() => { });

        window.__firebasePopupOpen = false;

        return {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            accessToken: token,
        };
    } catch (error) {
        window.__firebasePopupOpen = false;

        const mapped = AUTH_ERROR_MAP[error.code];
        if (mapped) {
            const authError = new Error(mapped.message);
            authError.code = mapped.code;
            throw authError;
        }

        logError('loginWithGoogle', error);
        throw error;
    }
};

export const handleRedirectResult = async () => {
    try {
        const result = await getRedirectResult(auth);
        if (!result) return null;

        const user = result.user;
        const token = await user.getIdToken();

        apiClient.get(API.AUTH_VERIFY).catch(() => { });

        return {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            accessToken: token,
        };
    } catch (error) {
        logError('Redirect result error', error);
        return null;
    }
};

export const logoutUser = async () => {
    try {
        await signOut(auth);
        return true;
    } catch (error) {
        logError('logoutUser', error);
        return false;
    }
};
