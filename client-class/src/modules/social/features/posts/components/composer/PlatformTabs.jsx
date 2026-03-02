import React, { Component } from "react";
import { cn } from "@/shared/utils/uiUtils";

class PlatformTabs extends Component {
  handleTabClick = (tabId, isLocked) => {
    if (isLocked) return;
    const { onTabChange } = this.props;
    onTabChange(tabId);
  };

  render() {
    const { tabs, activeTab, isEditMode, lockedPlatform } = this.props;

    return (
      <div className="flex items-center gap-1 bg-surface p-1 rounded-md border border-border">
        {tabs.map((tab) => {
          const isLocked =
            isEditMode && lockedPlatform && tab.id !== lockedPlatform;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className={cn(
                "px-4 py-1.5 rounded-md text-xs font-bold transition-all duration-200",
                isActive
                  ? "bg-background text-text-main shadow-sm ring-1 ring-black/5"
                  : isLocked
                    ? "text-text-muted cursor-not-allowed opacity-50"
                    : "text-text-secondary hover:text-text-main hover:bg-secondary/10",
              )}
              onClick={() => this.handleTabClick(tab.id, isLocked)}
              disabled={isLocked}
              title={isLocked ? "Tab locked in edit mode" : ""}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    );
  }
}

export default PlatformTabs;
