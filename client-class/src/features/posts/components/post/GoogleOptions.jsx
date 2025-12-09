import React from 'react';
const GoogleOptions = ({ topicType, setTopicType, cta, setCta, event, setEvent, offer, setOffer }) => {
    return (
        <div className="px-4 py-3 bg-slate-50 border-y border-slate-100 space-y-4">
            <div>
                <label className="block text-xs font-medium text-slate-500 mb-2">Post Type</label>
                <div className="flex gap-4">
                    {['STANDARD', 'EVENT', 'OFFER'].map(type => (
                        <label key={type} className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="radio"
                                name="topicType"
                                value={type}
                                checked={topicType === type}
                                onChange={(e) => setTopicType(e.target.value)}
                                className="text-blue-600 focus:ring-blue-500"
                            />
                            <span className="text-sm font-medium text-slate-700 capitalize">
                                {type.toLowerCase()}
                            </span>
                        </label>
                    ))}
                </div>
            </div>
            {topicType === 'EVENT' && (
                <div className="space-y-3 p-3 bg-white rounded-lg border border-slate-200">
                    <h4 className="text-sm font-medium text-slate-800">Event Details</h4>
                    <input
                        type="text"
                        placeholder="Event Title"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        value={event?.title || ''}
                        onChange={(e) => setEvent({ ...event, title: e.target.value })}
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-xs text-slate-500">Start Date & Time</label>
                            <input
                                type="datetime-local"
                                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                                value={event?.startDate || ''}
                                onChange={(e) => setEvent({ ...event, startDate: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="text-xs text-slate-500">End Date & Time</label>
                            <input
                                type="datetime-local"
                                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                                value={event?.endDate || ''}
                                onChange={(e) => setEvent({ ...event, endDate: e.target.value })}
                            />
                        </div>
                    </div>
                </div>
            )}
            {topicType === 'OFFER' && (
                <div className="space-y-3 p-3 bg-white rounded-lg border border-slate-200">
                    <h4 className="text-sm font-medium text-slate-800">Offer Details</h4>
                    <input
                        type="text"
                        placeholder="Offer Title"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        value={offer?.title || ''}
                        onChange={(e) => setOffer({ ...offer, title: e.target.value })}
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-xs text-slate-500">Start Date</label>
                            <input
                                type="datetime-local"
                                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                                value={offer?.startDate || ''}
                                onChange={(e) => setOffer({ ...offer, startDate: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="text-xs text-slate-500">End Date</label>
                            <input
                                type="datetime-local"
                                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                                value={offer?.endDate || ''}
                                onChange={(e) => setOffer({ ...offer, endDate: e.target.value })}
                            />
                        </div>
                    </div>
                    <input
                        type="text"
                        placeholder="Coupon Code (Optional)"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        value={offer?.couponCode || ''}
                        onChange={(e) => setOffer({ ...offer, couponCode: e.target.value })}
                    />
                    <input
                        type="url"
                        placeholder="Redeem Link"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        value={offer?.redeemUrl || ''}
                        onChange={(e) => setOffer({ ...offer, redeemUrl: e.target.value })}
                    />
                    <textarea
                        placeholder="Terms & Conditions (Optional)"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg resize-none h-20"
                        value={offer?.termsConditions || ''}
                        onChange={(e) => setOffer({ ...offer, termsConditions: e.target.value })}
                    />
                </div>
            )}
            <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={cta?.enabled || false}
                        onChange={(e) => setCta({ ...cta, enabled: e.target.checked })}
                        className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-slate-700">Add Call to Action</span>
                </label>
            </div>
            {cta?.enabled && (
                <div className="grid grid-cols-2 gap-3 animate-in fade-in slide-in-from-top-2">
                    <select
                        className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                        value={cta?.actionType || 'LEARN_MORE'}
                        onChange={(e) => setCta({ ...cta, actionType: e.target.value })}
                    >
                        <option value="BOOK">Book</option>
                        <option value="ORDER">Order Online</option>
                        <option value="SHOP">Buy</option>
                        <option value="LEARN_MORE">Learn More</option>
                        <option value="SIGN_UP">Sign Up</option>
                        <option value="CALL">Call Now</option>
                    </select>
                    {cta?.actionType !== 'CALL' && (
                        <input
                            type="url"
                            placeholder="Button URL"
                            className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                            value={cta?.url || ''}
                            onChange={(e) => setCta({ ...cta, url: e.target.value })}
                        />
                    )}
                </div>
            )}
        </div>
    );
};
export default GoogleOptions;
