import React, { Component } from 'react';
import { Facebook, Instagram, MapPin, MoreVertical, Trash2, RefreshCw, ExternalLink } from 'lucide-react';
import { withRouter, withUser } from '@/common/utils/hocs';
class AccountTable extends Component {
    constructor(props) {
        super(props);
        this.state = {
            openMenuId: null
        };
        this.menuRef = React.createRef();
    }
    componentDidMount() {
        document.addEventListener('mousedown', this.handleClickOutside);
    }
    componentWillUnmount() {
        document.removeEventListener('mousedown', this.handleClickOutside);
    }
    handleClickOutside = (event) => {
        if (this.menuRef.current && !this.menuRef.current.contains(event.target)) {
            this.setState({ openMenuId: null });
        }
    };
    toggleMenu = (accountId, e) => {
        e.stopPropagation();
        this.setState(prev => ({
            openMenuId: prev.openMenuId === accountId ? null : accountId
        }));
    };
    getProviderInfo = (provider) => {
        switch (provider) {
            case 'facebook_page':
                return {
                    icon: Facebook,
                    label: 'Facebook Page',
                    bgColor: 'bg-blue-600',
                    textColor: 'text-blue-600',
                    bgLight: 'bg-blue-50'
                };
            case 'instagram_business':
                return {
                    icon: Instagram,
                    label: 'Instagram Business',
                    bgColor: 'bg-gradient-to-tr from-purple-600 via-pink-600 to-orange-500',
                    textColor: 'text-pink-600',
                    bgLight: 'bg-pink-50'
                };
            case 'google_business':
                return {
                    icon: MapPin,
                    label: 'Google Business',
                    bgColor: 'bg-green-600',
                    textColor: 'text-green-600',
                    bgLight: 'bg-green-50'
                };
            default:
                return {
                    icon: ExternalLink,
                    label: 'Unknown',
                    bgColor: 'bg-slate-600',
                    textColor: 'text-slate-600',
                    bgLight: 'bg-slate-50'
                };
        }
    };
    handleRowClick = (account) => {
        const { navigate } = this.props;
        // Facebook/Instagram accounts -> Page Insights
        if (account.provider === 'facebook_page' || account.provider === 'instagram_business') {
            navigate(`/accounts/${account.id}`);
        } else {
            // Google Business -> Posts filtered by account
            navigate(`/posts?accountId=${account.id}&platform=${account.provider}&name=${encodeURIComponent(account.name)}`);
        }
    };
    handleDisconnect = (accountId, e) => {
        e.stopPropagation();
        this.setState({ openMenuId: null });
        const { onDisconnect } = this.props;
        if (onDisconnect) {
            onDisconnect(accountId);
        }
    };
    render() {
        const { socialAccounts = [] } = this.props;
        const { openMenuId } = this.state;
        return (
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-sm font-semibold">
                            <th className="py-4 px-6 w-32">Platform</th>
                            <th className="py-4 px-6">Account Name</th>
                            <th className="py-4 px-6">Provider ID</th>
                            <th className="py-4 px-6">Connected</th>
                            <th className="py-4 px-6">Status</th>
                            <th className="py-4 px-6 w-16"></th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {socialAccounts.map((account) => {
                            const providerInfo = this.getProviderInfo(account.provider);
                            const ProviderIcon = providerInfo.icon;
                            const isMenuOpen = openMenuId === account.id;
                            const hasExpiry = account.expiresAt;
                            const isExpiringSoon = hasExpiry && new Date(account.expiresAt) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
                            return (
                                <tr
                                    key={account.id}
                                    className="hover:bg-slate-50 transition-colors cursor-pointer"
                                    onClick={() => this.handleRowClick(account)}
                                >
                                    <td className="py-4 px-6">
                                        <div className="flex items-center gap-2">
                                            <div className={`w-8 h-8 rounded-full ${providerInfo.bgColor} flex items-center justify-center shrink-0`}>
                                                <ProviderIcon size={16} className="text-white" />
                                            </div>
                                            <span className="text-sm font-medium text-slate-700">{providerInfo.label.split(' ')[0]}</span>
                                        </div>
                                    </td>
                                    <td className="py-4 px-6">
                                        <div className="flex items-center gap-3">
                                            {account.avatar && (
                                                <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border-2 border-slate-100">
                                                    <img
                                                        src={account.avatar}
                                                        alt={account.name}
                                                        className="w-full h-full object-cover"
                                                    />
                                                </div>
                                            )}
                                            <div>
                                                <p className="font-medium text-slate-900">
                                                    {account.provider === 'instagram_business' && !account.name.startsWith('@') ? '@' : ''}
                                                    {account.name}
                                                </p>
                                                {account.connectedInstagram && (
                                                    <p className="text-xs text-slate-500 flex items-center gap-1">
                                                        <Instagram size={12} className="text-pink-500" />
                                                        <span>Connected: @{account.connectedInstagram.username}</span>
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="py-4 px-6">
                                        <code className="text-xs text-slate-600 bg-slate-100 px-2 py-1 rounded">
                                            {account.providerId.substring(0, 20)}{account.providerId.length > 20 ? '...' : ''}
                                        </code>
                                    </td>
                                    <td className="py-4 px-6">
                                        <span className="text-sm text-slate-600">
                                            {account.createdAt ? new Date(account.createdAt).toLocaleDateString() : 'Unknown'}
                                        </span>
                                    </td>
                                    <td className="py-4 px-6">
                                        <div className="flex items-center gap-2">
                                            {isExpiringSoon ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-yellow-50 text-yellow-700 border border-yellow-200">
                                                    <RefreshCw size={12} />
                                                    Expires Soon
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-200">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                                                    Active
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="py-4 px-6 text-right">
                                        <div className="relative" ref={this.menuRef}>
                                            <button
                                                className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100"
                                                onClick={(e) => this.toggleMenu(account.id, e)}
                                            >
                                                <MoreVertical size={20} />
                                            </button>
                                            {isMenuOpen && (
                                                <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-xl border border-slate-200 z-50 py-1 animate-in fade-in zoom-in duration-200">
                                                    <button
                                                        onClick={(e) => this.handleDisconnect(account.id, e)}
                                                        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                                                    >
                                                        <Trash2 size={16} />
                                                        <span>Disconnect</span>
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                        {socialAccounts.length === 0 && (
                            <tr>
                                <td colSpan={6} className="py-12 text-center">
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-2">
                                            <ExternalLink size={32} className="text-slate-400" />
                                        </div>
                                        <p className="text-slate-600 font-medium">No accounts connected yet</p>
                                        <p className="text-sm text-slate-500">Click "Connect Account" to get started</p>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        );
    }
}
const AccountTableWithUserAndRouter = withUser(withRouter(AccountTable));
export default AccountTableWithUserAndRouter;