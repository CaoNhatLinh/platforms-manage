
/**
 * Generic OAuth Popup Handler
 * Handles opening popup windows, checking for blockage, polling for closure, and listening for result messages.
 * 
 * @param {string} url - The URL to open in the popup
 * @param {string} title - The title of the popup window
 * @param {string} successEventType - The message event type to listen for success
 * @param {string} errorEventType - The message event type to listen for error
 * @returns {Promise<Object>} - Resolves with result object { success: true, count: number }
 */
export const handleOAuthPopup = (url, title, successEventType, errorEventType) => {
    const width = 600;
    const height = 700;
    const left = window.screen.width / 2 - width / 2;
    const top = window.screen.height / 2 - height / 2;

    const popup = window.open(
        url,
        title,
        `width=${width},height=${height},left=${left},top=${top},scrollbars=yes`
    );

    return new Promise((resolve, reject) => {
        if (!popup) {
            reject(new Error('Popup was blocked by browser. Please allow popups for this site.'));
            return;
        }

        let closedCheckCount = 0;
        const MAX_CLOSED_CHECKS = 3;

        const checkPopup = setInterval(() => {
            try {
                if (!popup || popup.closed) {
                    closedCheckCount++;
                    if (closedCheckCount >= MAX_CLOSED_CHECKS) {
                        clearInterval(checkPopup);
                        reject(new Error('OAuth popup was closed'));
                    }
                } else {
                    closedCheckCount = 0;
                }
            } catch {
                // Cross-origin error (normal behavior)
                closedCheckCount = 0;
            }
        }, 500);

        const handler = (event) => {
            if (event.origin !== window.location.origin) {
                return;
            }

            if (event.data.type === successEventType) {
                cleanup();
                resolve({
                    success: true,
                    count: event.data.count || 0
                });
            } else if (event.data.type === errorEventType) {
                cleanup();
                reject(new Error(event.data.error || 'OAuth failed'));
            }
        };

        const cleanup = () => {
            clearInterval(checkPopup);
            window.removeEventListener('message', handler);
            if (popup && !popup.closed) {
                popup.close();
            }
        };

        window.addEventListener('message', handler);
    });
};
