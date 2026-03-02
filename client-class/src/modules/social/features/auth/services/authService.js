import { API_BASE_URL } from '@/shared/constants/config';
import { logError } from '@/shared/utils/logger';
import { auth, googleProvider } from '@/core/firebase';
import {
    signInWithPopup,
    signInWithRedirect,
    getRedirectResult,
    signOut,
    onAuthStateChanged
} from 'firebase/auth';

// Re-export httpClient as apiClient for backward compatibility
// New code should import from '@/shared/services/httpClient' directly
import { httpClient as apiClient } from '@/shared/services/httpClient';
export { apiClient };

export const checkAuthentication = () => {
    return new Promise((resolve) => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            unsubscribe();
            if (user) {
                const token = await user.getIdToken();
                try {
                    await apiClient.get('/api/auth/verify');
                } catch (error) {
                    logError('Failed to sync user with server', error);
                }
                resolve({
                    uid: user.uid,
                    email: user.email,
                    displayName: user.displayName,
                    photoURL: user.photoURL,
                    accessToken: token
                });
            } else {
                resolve(null);
            }
        });
    });
};

export const loginWithGoogle = async (useRedirect = false) => {
    try {
        // Prevent duplicate popup
        if (window.__firebasePopupOpen) {
            throw new Error('Another login is in progress');
        }
        window.__firebasePopupOpen = true;

        // Clear existing auth state
        if (auth.currentUser) {
            await signOut(auth);
            await new Promise(resolve => setTimeout(resolve, 500));
        }

        if (useRedirect) {
            await signInWithRedirect(auth, googleProvider);
            return null;
        }

        // Test popup capability
        const testPopup = window.open('', '_blank', 'width=1,height=1');
        if (testPopup) {
            testPopup.close();
        } else {
            throw new Error('POPUP_BLOCKED_BY_BROWSER');
        }

        const result = await signInWithPopup(auth, googleProvider);
        const user = result.user;
        const token = await user.getIdToken();

        // Verify async (no await to prevent popup timeout)
        apiClient.get('/api/auth/verify').catch(() => { });

        window.__firebasePopupOpen = false;

        return {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            accessToken: token
        };
    } catch (error) {
        window.__firebasePopupOpen = false;

        if (error.code === 'auth/popup-closed-by-user') {
            const userFriendlyError = new Error('Login cancelled. Please try again.');
            userFriendlyError.code = 'POPUP_CLOSED';
            throw userFriendlyError;
        }

        if (error.code === 'auth/popup-blocked') {
            const popupBlockedError = new Error('Popup blocked. Please allow popups for this site.');
            popupBlockedError.code = 'POPUP_BLOCKED';
            throw popupBlockedError;
        }

        if (error.code === 'auth/cancelled-popup-request') {
            const cancelledError = new Error('Login cancelled. Please try again.');
            cancelledError.code = 'POPUP_CANCELLED';
            throw cancelledError;
        }

        if (error.code === 'auth/network-request-failed') {
            const networkError = new Error('Network error. Please check your connection.');
            networkError.code = 'NETWORK_ERROR';
            throw networkError;
        }

        if (error.code === 'auth/unauthorized-domain') {
            const domainError = new Error('Domain not authorized in Firebase Console.');
            domainError.code = 'UNAUTHORIZED_DOMAIN';
            throw domainError;
        }

        logError('loginWithGoogle', error);
        throw error;
    }
};

/**
 * Check for redirect result after page load
 */
export const handleRedirectResult = async () => {
    try {
        const result = await getRedirectResult(auth);
        if (result) {
            const user = result.user;
            const token = await user.getIdToken();

            // Verify async
            apiClient.get('/api/auth/verify').catch(() => { });

            return {
                uid: user.uid,
                email: user.email,
                displayName: user.displayName,
                photoURL: user.photoURL,
                accessToken: token
            };
        }
        return null;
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
