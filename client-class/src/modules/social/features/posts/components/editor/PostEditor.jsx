/**
 * PostEditor Component
 *
 * Router component cho các loại editor khác nhau
 * - Standard Post: StandardPostEditor
 * - Reel: ReelComposer (mới, 3-column layout)
 * - Story: StoryComposer (mới, unified layout)
 */
import React from "react";
import StandardPostEditor from "./StandardPostEditor";
import ReelComposer from "../reel/ReelComposer";
import StoryComposer from "../story/StoryComposer";

class PostEditor extends React.Component {
  constructor(props) {
    super(props);
    // Ref cho các bulk editors để parent có thể gọi publish
    this.reelComposerRef = React.createRef();
    this.storyComposerRef = React.createRef();
  }

  // Expose handlePublish để parent (Composer) có thể gọi
  handleBulkPublish = () => {
    if (this.props.isReel && this.reelComposerRef.current?.handlePublish) {
      this.reelComposerRef.current.handlePublish();
      return true;
    }
    if (this.props.isStory && this.storyComposerRef.current?.handlePublish) {
      this.storyComposerRef.current.handlePublish();
      return true;
    }
    return false;
  };

  render() {
    const {
      isStory,
      isReel,
      accounts,
      selectedAccountIds,
      onAccountToggle,
      onPublish,
      onClose,
      media,
      setMedia,
      onSelectMedia,
      onSelectedMediaChange,
      ...props
    } = this.props;

    if (isStory) {
      return (
        <StoryComposer
          ref={this.storyComposerRef}
          accounts={accounts}
          selectedAccountIds={selectedAccountIds}
          onPublish={onPublish}
          onClose={onClose}
          media={media}
          setMedia={setMedia}
          onSelectMedia={onSelectMedia}
          onSelectedMediaChange={onSelectedMediaChange}
        />
      );
    }

    if (isReel) {
      return (
        <ReelComposer
          ref={this.reelComposerRef}
          accounts={accounts}
          selectedAccountIds={selectedAccountIds}
          onAccountToggle={onAccountToggle}
          onPublish={onPublish}
          onClose={onClose}
          media={media}
          setMedia={setMedia}
          onSelectMedia={onSelectMedia}
          onSelectedMediaChange={onSelectedMediaChange}
        />
      );
    }

    return (
      <StandardPostEditor
        {...props}
        media={media}
        setMedia={setMedia}
        isPublished={this.props.isPublished}
        onSelectMedia={onSelectMedia}
      />
    );
  }
}

export default PostEditor;
