import React from "react";

import { PLATFORM_PREVIEW_TABS, PLATFORM_PREVIEW_CONFIG } from "../../../../constants/platformConfig";
import PostPreviewContainer from "../../../posts/preview/PostPreviewContainer";
import TabBar from "../../../shared/ui/TabBar";

/**
 * Preview panel with platform tab bar and PostPreviewContainer.
 * Replaces 4 duplicated preview blocks with a single data-driven render.
 */
class ComposerPreviewPanel extends React.PureComponent {
  renderPreview(platform) {
    const {
      socialAccounts,
      selectedAccountIds,
      getFinalData,
      isReel,
      isStory,
      activeMediaIndex,
      onMediaIndexChange,
    } = this.props;

    const config = PLATFORM_PREVIEW_CONFIG[platform];
    if (!config) return null;

    const data = getFinalData(platform);
    const accounts = Array.isArray(socialAccounts) ? socialAccounts : [];
    const user =
      accounts.find(
        (acc) =>
          selectedAccountIds.some(
            (id) => acc.id === id || acc.providerId === id,
          ) && acc.provider === config.provider,
      ) || { name: config.defaultUser };

    // Preserve per-platform overrides: google → isReel=false, tiktok → isReel=true
    const reelValue =
      platform === "tiktok" ? true : platform === "google" ? false : isReel;

    return (
      <div className="animate-in fade-in duration-300">
        <PostPreviewContainer
          data={data}
          platform={platform}
          user={user}
          isReel={reelValue}
          {...(platform !== "google" && { isStory })}
          activeIndex={activeMediaIndex}
          onSelectedIndexChange={onMediaIndexChange}
          darkMode={config.darkMode}
          firstComment={data.firstComment}
          firstCommentMedia={data.firstCommentMedia}
        />
      </div>
    );
  }

  render() {
    const { activePreviewTab, onTabChange } = this.props;

    return (
      <div className="bg-white rounded-lg border border-gray-200 flex flex-col min-w-0">
        <div className="px-3 py-2 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
          <h3 className="text-xs font-medium text-slate-500 leading-none">
            Preview
          </h3>
          <div className="w-1.5 h-1.5 bg-slate-900"></div>
        </div>
        <div className="p-1 pb-0">
          <div className="p-2 pb-0">
            <TabBar
              tabs={PLATFORM_PREVIEW_TABS}
              activeTab={activePreviewTab}
              onTabChange={onTabChange}
              variant="pill"
              size="md"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3 pt-2">
          {this.renderPreview(activePreviewTab)}
        </div>
      </div>
    );
  }
}

export default ComposerPreviewPanel;
