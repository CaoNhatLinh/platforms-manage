const POPUP_WIDTH = 600;
const POPUP_HEIGHT = 700;
const POLL_INTERVAL_MS = 500;
const MAX_CLOSED_CHECKS = 3;

export const handleOAuthPopup = (url, title, successEventType, errorEventType) => {
    const left = window.screen.width / 2 - POPUP_WIDTH / 2;
    const top = window.screen.height / 2 - POPUP_HEIGHT / 2;

    const popup = window.open(
        url,
        title,
        `width=${POPUP_WIDTH},height=${POPUP_HEIGHT},left=${left},top=${top},scrollbars=yes`
    );

    return new Promise((resolve, reject) => {
        if (!popup) {
            reject(new Error('Popup was blocked by browser. Please allow popups for this site.'));
            return;
        }

        let closedCheckCount = 0;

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
                closedCheckCount = 0;
            }
        }, POLL_INTERVAL_MS);

        const handler = (event) => {
            if (event.origin !== window.location.origin) return;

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
