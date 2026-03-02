import React, { Component } from "react";
import { HiPhoto, HiDocumentText, HiArchiveBox } from "react-icons/hi2";
import { cn } from "@/shared/utils/uiUtils";

const TABS = [
  { id: "media", label: "Media Assets", icon: HiPhoto },
  { id: "captions", label: "Caption Templates", icon: HiDocumentText },
];

/**
 * LibraryHeader - Clean minimal style matching Insights Dashboard
 */
class LibraryHeader extends Component {
  render() {
    const { activeTab, showArchived, onTabChange, onToggleShowArchived } =
      this.props;

    return (
      <div className="flex-shrink-0 z-30 bg-white border-b border-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between px-6 py-5 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              Library
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage your media assets and caption templates.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onToggleShowArchived}
              className={cn(
                "flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border transition-all",
                showArchived
                  ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-slate-300",
              )}
            >
              <HiArchiveBox className="w-4 h-4" />
              <span>{showArchived ? "Viewing Archived" : "Show Archived"}</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 flex items-center gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all relative rounded-t-lg border-b-2",
                activeTab === tab.id
                  ? "text-slate-900 border-slate-900 bg-slate-50/50"
                  : "text-slate-500 border-transparent hover:text-slate-700 hover:bg-slate-50",
              )}
            >
              <tab.icon
                className={cn(
                  "w-4 h-4",
                  activeTab === tab.id ? "text-slate-700" : "text-slate-400",
                )}
              />
              {tab.label}
            </button>
          ))}
        </div>
      </div>
    );
  }
}

export default LibraryHeader;
