import React, { useEffect } from 'react';
const FacebookCallback = () => {
    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const success = urlParams.get('success');
        const count = urlParams.get('count');
        const error = urlParams.get('error');
        if (window.opener) {
            if (error) {
                window.opener.postMessage({
                    type: 'FACEBOOK_OAUTH_ERROR',
                    error: decodeURIComponent(error)
                }, window.location.origin);
            } else if (success === 'facebook') {
                window.opener.postMessage({
                    type: 'FACEBOOK_OAUTH_SUCCESS',
                    count: parseInt(count || '0', 10)
                }, window.location.origin);
            }
            setTimeout(() => {
                window.close();
            }, 100);
        } else {
            window.location.href = '/accounts';
        }
    }, []);
    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
            <div className="text-center">
                <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-slate-600 font-medium">Processing OAuth...</p>
                <p className="text-slate-400 text-sm mt-2">This window will close automatically</p>
            </div>
        </div>
    );
};
export default FacebookCallback;
