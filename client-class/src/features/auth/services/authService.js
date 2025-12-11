import axios from 'axios';
import { API_BASE_URL } from '@/common/constants/config';
import { logError } from '@/common/utils';
import { auth, googleProvider } from '@/firebase';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
export const apiClient = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
    timeout: 180000, 
    headers: {
        'Content-Type': 'application/json',
    },
});
apiClient.interceptors.request.use(async (config) => {
    const user = auth.currentUser;
    if (user) {
        const token = await user.getIdToken();
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});
export const checkAuthentication = () => {
    return new Promise((resolve) => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            unsubscribe();
            if (user) {
                const token = await user.getIdToken();
                try {
                    await apiClient.get('/api/auth/verify');
                } catch (error) {
                    console.error("Failed to sync user with server", error);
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
export const loginWithGoogle = async () => {
    try {
        const result = await signInWithPopup(auth, googleProvider);
        const user = result.user;
        const token = await user.getIdToken();
        try {
            await apiClient.get('/api/auth/verify');
        } catch (error) {
            console.error("Failed to sync user with server", error);
        }
        return {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            accessToken: token
        };
    } catch (error) {
        logError('loginWithGoogle', error);
        throw error;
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
