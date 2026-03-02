/**
 * MainTabsNav - Navigation for main insight tabs (Overview, Results, Content)
 * Class Component
 */
import React, { Component } from "react";

class MainTabsNav extends Component {
  static defaultProps = {
    activeTab: "overview",
    onTabChange: () => {},
    rightContent: null,
  };

  static TABS = [
    { id: "overview", label: "Overview" },
    { id: "results", label: "Results" },
    { id: "content", label: "Content" },
  ];

  render() {
    const { activeTab, onTabChange, rightContent } = this.props;

    return (
      <div className="flex items-center justify-between mb-6 border-b border-slate-200">
        <nav className="flex -mb-px">
          {MainTabsNav.TABS.map((tab) => (
            <button
              key={tab.id}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors
              ${
                activeTab === tab.id
                  ? "text-gray-900 border-gray-900 font-semibold"
                  : "text-gray-500 border-transparent hover:text-gray-700"
              }`}
              onClick={() => onTabChange(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>
        {rightContent && <div className="py-2">{rightContent}</div>}
      </div>
    );
  }
}

export default MainTabsNav;
