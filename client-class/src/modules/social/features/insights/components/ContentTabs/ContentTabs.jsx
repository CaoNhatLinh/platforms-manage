import React, { Component } from "react";

/**
 * Content type tabs
 * Facebook: All, Posts, Reels
 * Instagram: All, Posts, Reels
 * Class Component
 */
class ContentTabs extends Component {
  // Tabs per platform - Stories removed (not fully supported in insights API)
  static FACEBOOK_TABS = [
    { id: "all", label: "All" },
    { id: "posts", label: "Posts" },
    { id: "reels", label: "Reels" },
  ];

  static INSTAGRAM_TABS = [
    { id: "all", label: "All" },
    { id: "posts", label: "Posts" },
    { id: "reels", label: "Reels" },
  ];

  static defaultProps = {
    activeTab: "all",
    onTabChange: null,
    className: "",
    platform: "facebook", // 'facebook' | 'instagram'
  };

  getTabs() {
    const { platform } = this.props;
    return platform === "instagram"
      ? ContentTabs.INSTAGRAM_TABS
      : ContentTabs.FACEBOOK_TABS;
  }

  render() {
    const { activeTab, onTabChange, className } = this.props;
    const tabs = this.getTabs();

    return (
      <div className={`flex gap-1 bg-slate-100 p-1 rounded-sm ${className}`}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange?.(tab.id)}
              className={`
                px-4 py-2 text-sm font-medium rounded-sm transition-all
                ${
                  isActive
                    ? "bg-white text-slate-800 shadow-sm"
                    : "text-slate-500 hover:text-slate-700 hover:bg-slate-200"
                }
              `}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    );
  }
}

export default ContentTabs;
