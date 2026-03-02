import React, { Component } from "react";
import { convertToSocialText } from "@/shared/utils";
import { normalizePost } from "@/shared/utils";
import {
  resolveAccountAvatar,
  resolveAccountName,
} from "@/shared/utils/accountUtils";
import { PostDetailSkeleton } from "@/shared/components/Skeleton/PostSkeleton";
import Preview from "./Preview";

class PreviewContainer extends Component {
  constructor(props) {
    super(props);
    this.state = {
      selectedIndex: 0,
      prevActiveIndex: props.activeIndex,
    };
  }

  componentDidMount() {
    this._isMounted = true;
  }

  componentWillUnmount() {
    this._isMounted = false;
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
    // Fallback chain: explicit user prop → data.account → data.accounts[0]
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
          // Instagram CDN URLs expire; stored avatar is the best available option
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
      // activeIndex,
      onDataChange,
      firstComment: propFirstComment, // NEW: receive strict props from Composer
      firstCommentMedia, // NEW: receive strict props from Composer
    } = this.props;

    if (loading || !data) {
      return <PostDetailSkeleton platform={platform} />;
    }

    const post = normalizePost({ ...data, platform, isReel, isStory });

    // Get platform-specific content from platformOverrides
    let text = data.text || data.content || "";
    let firstComment = "";

    if (data.platformOverrides && Array.isArray(data.platformOverrides)) {
      const platformOverride = data.platformOverrides.find(
        (override) => override.platform === platform,
      );
      if (platformOverride) {
        // Use platform-specific content if available
        if (platformOverride.content && platformOverride.content.trim()) {
          text = platformOverride.content;
        }
        // Get first comment from platformOverrides (fallback)
        if (platformOverride.firstComment) {
          firstComment = platformOverride.firstComment;
        }
      }
    }

    // Override with API first comment if available (from published posts)
    if (data.hasFirstComment && data.firstComment) {
      firstComment = data.firstComment.text || "";
    }

    // Override with explicit prop (for Composer Preview)
    if (propFirstComment) {
      firstComment = propFirstComment;
    }

    const formattedText = convertToSocialText(text);
    const userInfo = this.getUserInfo();

    return (
      <Preview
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

export default PreviewContainer;
