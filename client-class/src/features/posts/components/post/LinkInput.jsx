import React from 'react';
const LinkInput = ({ activeTab, link, setLink, hasMedia }) => {
    if (activeTab !== 'facebook' && activeTab !== 'google') return null;
    return (
        <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/30">
            <input
                type="url"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-400 transition-colors"
                placeholder="Add a link (e.g., https://example.com)"
                value={link || ''}
                onChange={(e) => setLink && setLink(e.target.value)}
            />
            {link && (
                <div className="mt-2 text-xs">
                    {hasMedia ? (
                        <div className="text-blue-600 flex items-center gap-1">
                            <span>Info:</span> Facebook will prioritize your media. This link will be appended to the caption.
                        </div>
                    ) : (
                        <div className="text-green-600 flex items-center gap-1">
                            <span>Success:</span> Link Preview will be generated.
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
export default LinkInput;
