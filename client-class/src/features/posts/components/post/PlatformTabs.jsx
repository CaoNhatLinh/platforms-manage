import React from 'react';

const PlatformTabs = ({ tabs, activeTab, onTabChange, isEditMode, lockedPlatform }) => {
    return (
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {tabs.map((tab) => {
                const isLocked = isEditMode && lockedPlatform && tab.id !== lockedPlatform;
                const isActive = activeTab === tab.id;
                return (
                    <button
                        key={tab.id}
                        type="button"
                        className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all duration-200 ${isActive
                                ? 'bg-white text-slate-900 shadow-sm'
                                : isLocked
                                    ? 'text-slate-300 cursor-not-allowed'
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                            }`}
                        onClick={() => !isLocked && onTabChange(tab.id)}
                        disabled={isLocked}
                        title={isLocked ? "Tab locked in edit mode" : ""}
                    >
                        {tab.label}
                    </button>
                );
            })}
        </div>
    );
};

export default PlatformTabs;
