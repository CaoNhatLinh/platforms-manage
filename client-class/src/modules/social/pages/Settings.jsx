import React, { Component } from "react";
import AISettings from "./AISettings";
import PlaceholderSettings from "./PlaceholderSettings";
import { cn } from "@/shared/utils/uiUtils";
import { SETTINGS_LABELS, SETTINGS_TABS } from "@/shared/constants/settings";
import * as HiIcons from "react-icons/hi2";

class Settings extends Component {
  constructor(props) {
    super(props);
    this.state = {
      activeTab: "ai", // 'ai' | 'placeholders'
    };
  }

  render() {
    const { activeTab } = this.state;

    return (
      <div className="flex flex-col h-full min-h-0 bg-white">
        {/* Header Section */}
        <div className="flex-shrink-0 px-6 py-6 border-b border-slate-100">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-10 h-10 bg-slate-100 text-slate-700 flex items-center justify-center rounded-lg">
              <HiIcons.HiOutlineCog6Tooth className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                {SETTINGS_LABELS.SYSTEM_SETTINGS}
              </h1>
              <p className="text-sm text-slate-500 mt-0.5">
                {SETTINGS_LABELS.CONSOLE_SUBTITLE}
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1">
            {SETTINGS_TABS.map((tab) => {
              const Icon = HiIcons[tab.icon];
              return (
                <button
                  key={tab.id}
                  onClick={() => this.setState({ activeTab: tab.id })}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all relative rounded-md",
                    activeTab === tab.id
                      ? "text-slate-900 bg-slate-100"
                      : "text-slate-500 hover:text-slate-700 hover:bg-slate-50",
                  )}
                >
                  <Icon
                    className={cn(
                      "w-4 h-4",
                      activeTab === tab.id
                        ? "text-slate-700"
                        : "text-slate-400",
                    )}
                  />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Area - Scrollable */}
        <div className="flex-1 overflow-y-auto custom-scrollbar bg-slate-50/30">
          <div className="max-w-6xl mx-auto">
            {activeTab === "ai" ? (
              <AISettings isEmbedded={true} />
            ) : (
              <PlaceholderSettings isEmbedded={true} />
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default Settings;
