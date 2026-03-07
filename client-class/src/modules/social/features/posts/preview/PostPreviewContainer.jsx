import React, { Component } from "react";

import { PostDetailSkeleton } from "../../shared/ui";
import { convertToSocialText } from "../../../utils/textUtils";
import { normalizePost } from "../../../utils/postUtils";
import {
  resolveAccountAvatar,
  resolveAccountName,
} from "../../../utils/accountUtils";

import PostPreview from "./PostPreview";

class PostPreviewContainer extends Component {
  constructor(props) {
    super(props);
    this.state = {
      selectedIndex: 0,
      prevActiveIndex: props.activeIndex,
    };
  }

  static getDerivedStateFromProps(nextProps, prevState) {
    const { activeIndex } = nextProps;
    if (
      typeof activeIndex === "number" &&
      activeIndex >= 0 &&
      activeIndex !== prevState.prevActiveIndex
    ) {
      return {
        prevActiveIndex: activeIndex,
        selectedIndex: activeIndex,
      };
    }
    return null;
  }

  handleSelectedIndexChange = (newIndex) => {
    this.setState({ selectedIndex: newIndex });
  };

  getUserInfo = () => {
    const { user, data, platform } = this.props;
    const accountData =
      user ||
      data?.account ||
      (data?.accounts && data.accounts.length > 0 ? data.accounts[0] : null);

    if (!accountData) return { name: "User Name", avatar: null };

    const isInstagram = platform === "instagram";

    if (isInstagram) {
      const igAccount = accountData.instagram_business_account;
      if (igAccount) {
        return {
          name: igAccount.username || resolveAccountName(accountData),
          avatar:
            resolveAccountAvatar(accountData) || igAccount.profile_picture_url,
        };
      }
    }
    return {
      name: resolveAccountName(accountData, "User Name"),
      avatar: resolveAccountAvatar(accountData),
    };
  };

  render() {
    const {
      data,
      platform,
      isReel,
      isStory,
      isPublished,
      metrics,
      loading,
      onMediaClick,
      createdAt,
      onDataChange,
      firstComment: propFirstComment,
      firstCommentMedia,
    } = this.props;

    if (loading || !data) {
      return <PostDetailSkeleton platform={platform} />;
    }

    const post = normalizePost({ ...data, platform, isReel, isStory });

    let text = data.text || data.content || "";
    let firstComment = "";

    if (data.platformOverrides && Array.isArray(data.platformOverrides)) {
      const platformOverride = data.platformOverrides.find(
        (override) => override.platform === platform,
      );
      if (platformOverride) {
        if (platformOverride.content && platformOverride.content.trim()) {
          text = platformOverride.content;
        }
        if (platformOverride.firstComment) {
          firstComment = platformOverride.firstComment;
        }
      }
    }

    if (data.hasFirstComment && data.firstComment) {
      firstComment = data.firstComment.text || "";
    }

    if (propFirstComment) {
      firstComment = propFirstComment;
    }

    const formattedText = convertToSocialText(text);
    const userInfo = this.getUserInfo();

    return (
      <PostPreview
        data={post}
        platform={platform}
        user={userInfo}
        isReel={isReel}
        isStory={isStory}
        isPublished={isPublished}
        metrics={metrics}
        loading={loading}
        formattedText={formattedText}
        firstComment={firstComment}
        firstCommentMedia={firstCommentMedia}
        link={data.link}
        onMediaClick={onMediaClick}
        createdAt={createdAt}
        activeIndex={this.state.selectedIndex}
        onDataChange={onDataChange}
        onSelectedIndexChange={this.handleSelectedIndexChange}
      />
    );
  }
}

export default PostPreviewContainer;
