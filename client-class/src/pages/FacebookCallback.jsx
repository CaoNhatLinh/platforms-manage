import React, { Component } from 'react';

class FacebookCallback extends Component {
    constructor(props) {
        super(props);
        
        const urlParams = new URLSearchParams(window.location.search);
        const success = urlParams.get('success');
        const count = urlParams.get('count');
        const error = urlParams.get('error');
        
        const status = error ? 'error' : success === 'facebook' ? 'success' : 'processing';
        const message = error
            ? decodeURIComponent(error)
            : success === 'facebook'
                ? `Connected ${count || 0} account(s) successfully!`
                : '';
        
        this.state = {
            cannotClose: false,
            status,
            message,
            error,
            success,
            count
        };
    }

    componentDidMount() {
        const { error, success, count, status } = this.state;
        
        if (window.opener && !window.opener.closed) {
            try {
                if (error) {
                    window.opener.postMessage({
                        type: 'FACEBOOK_OAUTH_ERROR',
                        error: decodeURIComponent(error)
                    }, '*');
                } else if (success === 'facebook') {
                    window.opener.postMessage({
                        type: 'FACEBOOK_OAUTH_SUCCESS',
                        count: parseInt(count || '0', 10)
                    }, '*');
                }
            } catch (e) {
                console.log('Could not communicate with opener:', e);
            }
        }

        if (status !== 'processing') {
            const tryClose = () => {
                try {
                    window.close();
                    setTimeout(() => {
                        if (!window.closed) {
                            this.setState({ cannotClose: true });
                        }
                    }, 1000);
                } catch (e) {
                    console.log('Cannot close window:', e);
                    this.setState({ cannotClose: true });
                }
            };
            setTimeout(tryClose, 500);
        }
    }

    handleManualClose = () => {
        try {
            window.close();
        } catch {
            window.location.href = '/accounts';
        }
    };

    render() {
        const { cannotClose, status, message } = this.state;
        
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="text-center max-w-md px-6">
                    {status === 'processing' && (
                    <>
                        <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
                        <p className="text-slate-600 font-medium">Processing OAuth...</p>
                        <p className="text-slate-400 text-sm mt-2">Please wait...</p>
                    </>
                )}
                {status === 'success' && (
                    <>
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <p className="text-green-600 font-medium text-lg">{message}</p>
                        {cannotClose ? (
                            <button
                                onClick={handleManualClose}
                                className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                            >
                                Close Window
                            </button>
                        ) : (
                            <p className="text-slate-400 text-sm mt-2">Closing window...</p>
                        )}
                    </>
                )}
                {status === 'error' && (
                    <>
                        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </div>
                        <p className="text-red-600 font-medium">Connection Failed</p>
                        <p className="text-slate-500 text-sm mt-2">{message}</p>
                        <button
                            onClick={this.handleManualClose}
                            className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                        >
                            Close Window
                        </button>
                    </>
                )}
            </div>
        </div>
        );
    }
}

export default FacebookCallback;
