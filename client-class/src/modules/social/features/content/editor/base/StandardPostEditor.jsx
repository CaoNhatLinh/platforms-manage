import React from "react";

import { PLATFORM_TABS } from "../../../../constants/platformConfig";

import PlatformWarnings from "../../composer/panels/PlatformWarnings";
import PlatformTabs from "../../composer/panels/PlatformTabs";
import GoogleOptions from "../../../posts/post/platform-options/GoogleOptions";
import TikTokOptions from "../../../posts/post/platform-options/TikTokOptions";
import BaseEditor from "./BaseEditor";
import LinkInput from "../toolbar/LinkInput";

class StandardPostEditor extends React.Component {
  render() {
    const {
      postText,
      setPostText,
      link,
      setLink,
      media,
      setMedia,
      activeTab,
      onTabChange,
      isUploading,
      onUploadStatusChange,
      isEditMode,
      lockedPlatform,
      topicType,
      setTopicType,
      cta,
      setCta,
      event,
      setEvent,
      offer,
      setOffer,
      tiktokOptions,
      setTiktokOptions,
      firstComment,
      setFirstComment,
      firstCommentMedia,
      setFirstCommentMedia,
      selectedAccounts,
    } = this.props;
    return (
      <div className="flex-1 flex flex-col bg-surface h-full overflow-hidden relative">
        <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-surface shrink-0 z-10">
          <PlatformTabs
            tabs={PLATFORM_TABS}
            activeTab={activeTab}
            onTabChange={onTabChange}
            isEditMode={isEditMode}
            lockedPlatform={lockedPlatform}
          />
        </div>
        <div className="flex-1 overflow-hidden relative flex flex-col bg-background/30">
          <BaseEditor
            postText={postText}
            setPostText={setPostText}
            media={media}
            setMedia={setMedia}
            activeTab={activeTab}
            isUploading={isUploading}
            onUploadStatusChange={onUploadStatusChange}
            placeholder={
              activeTab === "instagram"
                ? "Write a caption..."
                : "What's on your mind?"
            }
            isPublished={this.props.isPublished}
            firstComment={firstComment}
            setFirstComment={setFirstComment}
            firstCommentMedia={firstCommentMedia}
            setFirstCommentMedia={setFirstCommentMedia}
            selectedAccounts={selectedAccounts}
          >
            {activeTab === "google" && (
              <GoogleOptions
                topicType={topicType}
                setTopicType={setTopicType}
                cta={cta}
                setCta={setCta}
                event={event}
                setEvent={setEvent}
                offer={offer}
                setOffer={setOffer}
              />
            )}
            {activeTab === "tiktok" && (
              <TikTokOptions
                tiktokOptions={tiktokOptions}
                setTiktokOptions={setTiktokOptions}
                hasVideo={media.some(
                  (m) =>
                    m.type?.startsWith("video") || m.resource_type === "video",
                )}
              />
            )}
            <LinkInput
              activeTab={activeTab}
              link={link}
              setLink={setLink}
              hasMedia={media.length > 0}
            />
            <PlatformWarnings
              activeTab={activeTab}
              media={media}
              isReel={false}
              isStory={false}
            />
          </BaseEditor>
        </div>
      </div>
    );
  }
}
export default StandardPostEditor;
