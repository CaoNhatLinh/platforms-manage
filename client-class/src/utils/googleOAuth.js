
export const connectGoogleAccount = (userId) => {
    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const authUrl = `${backendUrl}/api/accounts/auth/google?userId=${userId}`;
    const width = 600;
    const height = 700;
    const left = window.screen.width / 2 - width / 2;
    const top = window.screen.height / 2 - height / 2;
    const popup = window.open(
        authUrl,
        'Google OAuth',
        `width=${width},height=${height},left=${left},top=${top},scrollbars=yes`
    );
    return new Promise((resolve, reject) => {
        if (!popup) {
            reject(new Error('Popup was blocked by browser. Please allow popups for this site.'));
            return;
        }
        const checkPopup = setInterval(() => {
            if (!popup || popup.closed) {
                clearInterval(checkPopup);
                reject(new Error('OAuth popup was closed'));
            }
        }, 1000);
        window.addEventListener('message', function handler(event) {
            if (event.origin !== window.location.origin) {
                return;
            }
            if (event.data.type === 'GOOGLE_OAUTH_SUCCESS') {
                clearInterval(checkPopup);
                window.removeEventListener('message', handler);
                if (popup && !popup.closed) {
                    popup.close();
                }
                resolve({
                    success: true,
                    count: event.data.count || 0
                });
            } else if (event.data.type === 'GOOGLE_OAUTH_ERROR') {
                clearInterval(checkPopup);
                window.removeEventListener('message', handler);
                if (popup && !popup.closed) {
                    popup.close();
                }
                reject(new Error(event.data.error || 'OAuth failed'));
            }
        });
    });
};
