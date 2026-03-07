import React from "react";
import { toast } from "react-hot-toast";
import {
  HiChatBubbleBottomCenterText,
  HiPhoto,
  HiXMark,
} from "react-icons/hi2";

import PlaceholderInput from "../../../shared/ui/PlaceholderInput";
import { prepareLocalMedia } from "../../../../utils/mediaUtils";
import { cn } from "../../../../utils/uiUtils";

const FIRST_COMMENT_WARNING_LIMIT = 2000;
const FIRST_COMMENT_MAX_LIMIT = 2200;
const FIRST_COMMENT_MEDIA_LIMIT = 1;

/**
 * Self-contained first-comment section for BaseEditor.
 * Owns its own expand/collapse state and media handling.
 */
class FirstCommentSection extends React.PureComponent {
  constructor(props) {
    super(props);
    this.state = {
      showInput: !!props.firstComment,
    };
  }

  handleToggleInput = () => {
    this.setState((prev) => ({ showInput: !prev.showInput }));
  };

  handleClear = () => {
    this.props.setFirstComment("");
    this.setState({ showInput: false });
  };

  handleChange = (val) => {
    this.props.setFirstComment(val);
  };

  handleMediaSelect = async (e) => {
    if (this.props.isPublished) return;
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const { firstCommentMedia, setFirstCommentMedia } = this.props;

    if (
      firstCommentMedia &&
      firstCommentMedia.length >= FIRST_COMMENT_MEDIA_LIMIT
    ) {
      toast.error("Only 1 media item allowed for First Comment");
      return;
    }

    const localMedia = await prepareLocalMedia(files);
    const toAdd = localMedia.slice(0, FIRST_COMMENT_MEDIA_LIMIT);
    setFirstCommentMedia([...(firstCommentMedia || []), ...toAdd]);
    e.target.value = "";
  };

  handleRemoveMedia = () => {
    if (this.props.setFirstCommentMedia) {
      this.props.setFirstCommentMedia([]);
    }
  };

  render() {
    const {
      activeTab,
      selectedAccounts,
      setFirstComment,
      firstComment,
      firstCommentMedia,
      setFirstCommentMedia,
    } = this.props;
    const { showInput } = this.state;

    const hasFacebookOrInstagram = selectedAccounts?.some(
      (acc) =>
        acc.provider === "facebook_page" ||
        acc.provider === "instagram_business",
    );
    const shouldShow =
      (activeTab === "facebook" ||
        activeTab === "instagram" ||
        activeTab === "google" ||
        activeTab === "tiktok" ||
        (activeTab === "original" && hasFacebookOrInstagram)) &&
      setFirstComment;

    if (!shouldShow) return null;

    const charCount = firstComment?.length || 0;
    const isWarning = charCount > FIRST_COMMENT_WARNING_LIMIT;
    const isError = charCount > FIRST_COMMENT_MAX_LIMIT;
    const isExpanded = showInput || firstComment;

    return (
      <div className="px-3 py-2 border-t border-border/50">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={this.handleToggleInput}
            className={cn(
              "flex items-center gap-2 text-sm transition-colors",
              isExpanded
                ? "text-slate-900"
                : "text-text-muted hover:text-text-main",
            )}
          >
            <HiChatBubbleBottomCenterText size={16} />
            {isExpanded ? "First Comment" : "Add First Comment"}
          </button>

          {firstComment && (
            <button
              type="button"
              onClick={this.handleClear}
              className="text-text-muted hover:text-red-500 p-1 transition-colors"
              title="Clear first comment"
            >
              <HiXMark size={16} />
            </button>
          )}
        </div>

        {isExpanded && (
          <div className="mt-2">
            <PlaceholderInput
              value={firstComment || ""}
              onChange={this.handleChange}
              placeholder="This will be posted as the first comment after publishing..."
              className={cn(
                "w-full px-3 py-2 text-sm bg-background border rounded-md resize-none focus:outline-none focus:ring-2 min-h-[80px]",
                isError
                  ? "border-red-500 focus:ring-red-500/30"
                  : isWarning
                    ? "border-yellow-500 focus:ring-yellow-500/30"
                    : "border-border focus:ring-slate-900/10",
              )}
              rows={3}
            />
            <div className="flex justify-between items-center mt-2">
              <div className="flex items-center gap-2">
                {setFirstCommentMedia &&
                  (!firstCommentMedia ||
                    firstCommentMedia.length === 0) && (
                    <label
                      className="cursor-pointer text-text-muted hover:text-slate-900 transition-colors p-1 rounded-md hover:bg-slate-100"
                      title="Add Image/Video"
                    >
                      <input
                        type="file"
                        accept="image/*,video/*"
                        multiple={false}
                        className="hidden"
                        onChange={this.handleMediaSelect}
                      />
                      <HiPhoto size={20} />
                    </label>
                  )}
                <p className="text-xs text-text-muted">
                  Great for hashtags or links!
                </p>
              </div>
              <span
                className={cn(
                  "text-xs font-medium",
                  isError
                    ? "text-red-500"
                    : isWarning
                      ? "text-yellow-500"
                      : "text-text-muted",
                )}
              >
                {charCount}/{FIRST_COMMENT_MAX_LIMIT}
              </span>
            </div>

            {firstCommentMedia && firstCommentMedia.length > 0 && (
              <div className="mt-3 grid grid-cols-1 gap-2 max-w-[200px]">
                {firstCommentMedia.map((m, idx) => (
                  <div
                    key={idx}
                    className="relative group rounded-md overflow-hidden border border-border bg-black/5 aspect-square"
                  >
                    {m.type === "video" ? (
                      <video
                        src={m.url}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <img
                        src={m.url}
                        alt="First comment media"
                        className="w-full h-full object-cover"
                      />
                    )}
                    <button
                      onClick={this.handleRemoveMedia}
                      className="absolute top-1 right-1 p-1 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
                      title="Remove media"
                    >
                      <HiXMark size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }
}

export default FirstCommentSection;
