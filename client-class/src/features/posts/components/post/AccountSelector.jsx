import React, { useState } from 'react';
import { Check, Search, Facebook, Instagram, MapPin, Lock } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
const AccountSelector = ({ socialAccounts, selectedAccountIds, onToggleAccount, disabled = false, disabledMessage = '' }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const filteredAccounts = socialAccounts.filter(acc =>
        acc.name.toLowerCase().includes(searchTerm.toLowerCase())
    );  
    const getProviderColor = (provider) => {
        switch (provider) {
            case 'facebook_page': return 'text-blue-600 bg-blue-100';
            case 'instagram_business': return 'text-pink-600 bg-pink-100';
            case 'google_business': return 'text-green-600 bg-green-100';
            default: return 'text-slate-600 bg-slate-100';
        }
    };
    const getProviderIcon = (provider) => {
        switch (provider) {
            case 'facebook_page': return <Facebook size={14} />;
            case 'instagram_business': return <Instagram size={14} />;
            case 'google_business': return <MapPin size={14} />;
            default: return null;
        }
    };
    const handleToggle = (accountId) => {
        if (disabled) return;
        onToggleAccount(accountId);
    };
    return (
        <div className="flex flex-col h-full bg-slate-50/50 border-r border-slate-200 w-80 flex-shrink-0 transition-all duration-300">
            <div className="p-5 border-b border-slate-200 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h3 className="font-bold text-slate-800 text-lg tracking-tight">Select Accounts</h3>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">Choose where to publish</p>
                    </div>
                    <span className={twMerge(
                        "text-xs font-bold px-2.5 py-1 rounded-full transition-colors",
                        selectedAccountIds.length > 0
                            ? "bg-blue-100 text-blue-700"
                            : "bg-slate-100 text-slate-500"
                    )}>
                        {selectedAccountIds.length}
                    </span>
                </div>
                {disabled && disabledMessage && (
                    <div className="mb-3 p-2.5 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2">
                        <Lock size={14} className="text-amber-600 flex-shrink-0" />
                        <p className="text-xs text-amber-700 font-medium">{disabledMessage}</p>
                    </div>
                )}
                <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={16} />
                    <input
                        type="text"
                        placeholder="Search accounts..."
                        className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border-slate-200 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400 shadow-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        disabled={disabled}
                    />
                </div>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin scrollbar-thumb-slate-200">
                {filteredAccounts.map(account => {
                    const isSelected = selectedAccountIds.includes(account.id);
                    const providerStyle = getProviderColor(account.provider);
                    return (
                        <div
                            key={account.id}
                            onClick={() => handleToggle(account.id)}
                            className={twMerge(
                                "group relative p-3 rounded-xl border-2 transition-all duration-200 ease-out select-none",
                                disabled ? "cursor-not-allowed opacity-70" : "cursor-pointer",
                                isSelected
                                    ? "bg-white border-blue-500 shadow-md shadow-blue-500/5 ring-1 ring-blue-500/20"
                                    : disabled
                                        ? "bg-slate-50 border-transparent"
                                        : "bg-white border-transparent hover:border-slate-200 shadow-sm hover:shadow-md hover:-translate-y-0.5"
                            )}
                        >
                            <div className="flex items-start gap-3">
                                <div className="relative flex-shrink-0">
                                    <div className={twMerge(
                                        "w-12 h-12 rounded-xl overflow-hidden transition-all duration-200 shadow-sm",
                                        isSelected ? "ring-2 ring-offset-2 ring-blue-500" : "ring-1 ring-slate-100"
                                    )}>
                                        {account.avatar ? (
                                            <img src={account.avatar} alt={account.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-500 font-bold text-lg">
                                                {account.name[0]}
                                            </div>
                                        )}
                                    </div>
                                    <div className={twMerge(
                                        "absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-sm",
                                        providerStyle
                                    )}>
                                        {getProviderIcon(account.provider)}
                                    </div>
                                </div>
                                <div className="flex-1 min-w-0 pt-0.5">
                                    <h4 className={twMerge(
                                        "font-bold text-sm truncate transition-colors",
                                        isSelected ? "text-blue-700" : "text-slate-700"
                                    )}>
                                        {account.name}
                                    </h4>
                                    <p className="text-xs text-slate-500 capitalize mt-0.5 flex items-center gap-1">
                                        {account.provider.replace('_', ' ')}
                                    </p>
                                </div>
                                <div className={twMerge(
                                    "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-200 flex-shrink-0",
                                    isSelected
                                        ? "bg-blue-500 border-blue-500 scale-100 shadow-sm"
                                        : "border-slate-200 bg-slate-50 group-hover:border-blue-300"
                                )}>
                                    <Check size={14} className={twMerge(
                                        "text-white transition-transform duration-200",
                                        isSelected ? "scale-100" : "scale-0"
                                    )} strokeWidth={3} />
                                </div>
                            </div>
                            {account.provider === 'facebook_page' && account.connectedInstagram && (
                                <div className={twMerge(
                                    "mt-3 flex items-center gap-2 p-2 rounded-lg text-xs font-medium transition-colors border",
                                    isSelected
                                        ? "bg-blue-50/50 border-blue-100 text-blue-700"
                                        : "bg-slate-50 border-slate-100 text-slate-600"
                                )}>
                                    <div className="p-1 bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500 text-white rounded-md shadow-sm">
                                        <Instagram size={10} />
                                    </div>
                                    <span className="truncate flex-1">
                                        Linked: <span className="font-semibold">@{account.connectedInstagram.username}</span>
                                    </span>
                                </div>
                            )}
                        </div>
                    );
                })}
                {filteredAccounts.length === 0 && (
                    <div className="text-center py-8 px-4">
                        <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-400">
                            <Search size={20} />
                        </div>
                        <p className="text-sm text-slate-500 font-medium">No accounts found</p>
                        <p className="text-xs text-slate-400 mt-1">Try searching for something else</p>
                    </div>
                )}
            </div>
        </div>
    );
};
export default AccountSelector;
