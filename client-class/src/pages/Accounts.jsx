import React, { Component } from 'react';
import { withUser } from '@/common/utils/hocs';
import AccountTable from '@/features/accounts/components/AccountTable';
import { Facebook, Instagram, MapPin, ChevronDown } from 'lucide-react';
import { getConnectedAccounts, disconnectAccount } from '@/features/accounts/services/accountService';
import { connectFacebookAccount } from '@/common/utils/facebookOAuth';
import { connectGoogleAccount } from '@/common/utils/googleOAuth';
import { toast } from 'react-hot-toast';
class Accounts extends Component {
    constructor(props) {
        super(props);
        this.state = {
            socialAccounts: [],
            isLoading: true,
            error: null,
            isConnectMenuOpen: false
        };
        this.connectMenuRef = React.createRef();
    }
    componentDidMount() {
        this.fetchAccounts();
        // Dùng 'click' thay vì 'mousedown' để tránh đóng menu trước khi button onClick được trigger
        document.addEventListener('click', this.handleClickOutside);
    }
    componentWillUnmount() {
        document.removeEventListener('click', this.handleClickOutside);
    }
    componentDidUpdate(prevProps) {
        if (prevProps.user !== this.props.user) {
            this.fetchAccounts();
        }
    }
    handleClickOutside = (event) => {
        if (this.connectMenuRef.current && !this.connectMenuRef.current.contains(event.target)) {
            this.setState({ isConnectMenuOpen: false });
        }
    };
    fetchAccounts = async () => {
        const { user } = this.props;
        if (!user) {
            this.setState({ isLoading: false, socialAccounts: [] });
            return;
        }
        this.setState({ isLoading: true, error: null });
        try {
            const socialAccounts = await getConnectedAccounts();
            this.setState({ socialAccounts, isLoading: false });
        } catch (error) {
            console.error("Failed to load social accounts", error);
            this.setState({
                error: error.message || "Failed to load social accounts",
                isLoading: false
            });
        }
    };
    handleConnectFacebook = async () => {
        console.log('[Accounts] handleConnectFacebook called');
        this.setState({ isConnectMenuOpen: false });
        const { user } = this.props;
        console.log('[Accounts] User:', user);

        if (!user) {
            console.log('[Accounts] No user found');
            toast.error('Please login first');
            return;
        }

        const loadingToast = toast.loading('Connecting to Facebook...');
        console.log('[Accounts] Starting Facebook OAuth with userId:', user.uid);

        try {
            const result = await connectFacebookAccount(user.uid);
            console.log('[Accounts] Facebook OAuth result:', result);
            toast.success(`Successfully connected ${result.count} Facebook/Instagram account(s)!`, { id: loadingToast });
            this.fetchAccounts();
        } catch (error) {
            console.error("[Accounts] Failed to connect Facebook account", error);
            toast.error(error.message || "Failed to connect Facebook account", { id: loadingToast });
        }
    };
    handleConnectGoogle = async () => {
        console.log('[Accounts] handleConnectGoogle called');
        this.setState({ isConnectMenuOpen: false });
        const { user } = this.props;
        console.log('[Accounts] User:', user);

        if (!user) {
            console.log('[Accounts] No user found');
            toast.error('Please login first');
            return;
        }

        const loadingToast = toast.loading('Connecting to Google Business...');
        console.log('[Accounts] Starting Google OAuth with userId:', user.uid);

        try {
            const result = await connectGoogleAccount(user.uid);
            console.log('[Accounts] Google OAuth result:', result);
            toast.success(`Successfully connected ${result.count} Google Business location(s)!`, { id: loadingToast });
            this.fetchAccounts();
        } catch (error) {
            console.error("[Accounts] Failed to connect Google account", error);
            toast.error(error.message || "Failed to connect Google Business", { id: loadingToast });
        }
    };
    handleDisconnect = async (accountId) => {
        if (!window.confirm('Are you sure you want to disconnect this account?')) {
            return;
        }
        try {
            await disconnectAccount(accountId);
            toast.success('Account disconnected successfully!');
            this.fetchAccounts();
        } catch (error) {
            console.error("Failed to disconnect account", error);
            toast.error("Failed to disconnect account. Please try again.");
        }
    };
    render() {
        const { socialAccounts, isLoading, error, isConnectMenuOpen } = this.state;
        return (
            <div className="p-8 max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Connected Accounts</h1>
                        <p className="text-slate-500 mt-1">Manage your connected social media accounts and pages.</p>
                    </div>
                    <div className="relative" ref={this.connectMenuRef}>
                        <button
                            onClick={() => this.setState({ isConnectMenuOpen: !isConnectMenuOpen })}
                            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm"
                        >
                            <span>Connect Account</span>
                            <ChevronDown size={18} />
                        </button>
                        {isConnectMenuOpen && (
                            <div className="absolute right-0 mt-2 w-72 bg-white rounded-lg shadow-xl border border-slate-100 z-50 py-1 animate-in fade-in zoom-in duration-200">
                                <button
                                    onClick={this.handleConnectFacebook}
                                    className="w-full text-left px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                                >
                                    <div className="bg-blue-100 p-2 rounded-md text-blue-600">
                                        <Facebook size={20} />
                                    </div>
                                    <div>
                                        <p className="font-medium">Connect Facebook & Instagram</p>
                                        <p className="text-xs text-slate-500">Pages and Business accounts</p>
                                    </div>
                                </button>
                                <button
                                    onClick={this.handleConnectGoogle}
                                    className="w-full text-left px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                                >
                                    <div className="bg-green-100 p-2 rounded-md text-green-600">
                                        <MapPin size={20} />
                                    </div>
                                    <div>
                                        <p className="font-medium">Connect Google Business</p>
                                        <p className="text-xs text-slate-500">Business locations</p>
                                    </div>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                ) : error ? (
                    <div className="bg-red-50 text-red-600 p-4 rounded-md border border-red-100">
                        Error loading accounts: {error}
                    </div>
                ) : (
                    <AccountTable
                        socialAccounts={socialAccounts || []}
                        onDisconnect={this.handleDisconnect}
                    />
                )}
            </div>
        );
    }
}
const EnhancedAccounts = withUser(Accounts);
export default EnhancedAccounts;