import { Component } from "react";

import TabBar from "../../shared/ui/TabBar";

class ContentTabs extends Component {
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
    platform: "facebook", 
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
      <TabBar
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={onTabChange}
        variant="segmented"
        size="md"
        fullWidth={false}
        className={className}
      />
    );
  }
}

export default ContentTabs;
