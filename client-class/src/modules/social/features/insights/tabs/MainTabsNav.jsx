import { Component } from "react";

import TabBar from "../../shared/ui/TabBar";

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
        <TabBar
          tabs={MainTabsNav.TABS}
          activeTab={activeTab}
          onTabChange={onTabChange}
          variant="underline"
          size="md"
          fullWidth={false}
        />
        {rightContent && <div className="py-2">{rightContent}</div>}
      </div>
    );
  }
}

export default MainTabsNav;
