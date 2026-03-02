import React from "react";
import { createPortal } from "react-dom";
import {
  HiHashtag,
  HiFaceSmile,
  HiChatBubbleBottomCenterText,
  HiXMark,
  HiPhoto,
  HiDocumentText,
  HiCommandLine,
} from "react-icons/hi2";
import EmojiPicker from "emoji-picker-react";
import { toast } from "react-hot-toast";
import MediaUploader from "../media/MediaUploader";
import MediaEditorModal from "../media/MediaEditorModal";
import AIEnhanceModal from "../modals/AIEnhanceModal";
import UrlInputModal from "../modals/UrlInputModal";
import EditorToolbar from "./EditorToolbar";
import HashtagManager from "./HashtagManager";
import CaptionTemplateManager from "./CaptionTemplateManager";
import PlaceholderPicker from "@/shared/components/ui/PlaceholderPicker";
import PlaceholderInput from "@/shared/components/ui/PlaceholderInput";
import {
  prepareLocalMedia,
  createMediaFromUrl,
} from "@/shared/utils/mediaUtils";
import FloatingAIMenu from "./FloatingAIMenu";
import AIResultPreviewModal from "../modals/AIResultPreviewModal";
import { aiService } from "@/shared/services/aiService";
import captionTemplateService from "@/shared/services/captionTemplateService";
import hashtagService from "@/shared/services/hashtagService";
import RichTextEditor from "@/shared/components/RichTextEditor/RichTextEditor";
import { stripHTML } from "@/shared/utils";
import { cn } from "@/shared/utils/uiUtils";
import { logError } from "@/shared/utils/logger";

const markdownToHtml = (text) => {
  if (!text) return "";
  return text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") // Bold
    .replace(/\*(.*?)\*/g, "<em>$1</em>") // Italic
    .replace(/(?:\r\n|\r|\n)/g, "<br>"); // Newlines
};

class BaseEditor extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      showEmojiPicker: false,
      showUrlInput: false,
      urlInputValue: "",
      urlMediaType: "image",
      showAIModal: false,
      isEnhancing: false,
      enhancedText: null,
      showHashtagManager: false,
      showCaptionTemplateManager: false,
      selectionMenu: null,
      aiResultModal: {
        isOpen: false,
        isLoading: false,
        originalText: "",
        resultText: null,
        actionType: null, // 'rephrase', 'tone', 'shorten', 'expand', 'translate', 'hashtag'
        actionParam: null, // e.g. 'professional', 'English'
      },
      showFirstCommentInput: false, // NEW: toggle hiển thị first comment input
      editingMediaIndex: null, // NEW: index of media being edited
      showPlaceholderPicker: false, // PlaceholderPicker modal
    };
    this.richTextRef = React.createRef();
  }

  // Chỉ tạo local preview - không upload lên cloud
  handleFileSelect = async (files) => {
    if (this.props.isPublished) return;
    const { setMedia, media } = this.props;
    const localMedia = await prepareLocalMedia(files);
    setMedia([...media, ...localMedia]);
  };

  removeMedia = (index) => {
    if (this.props.isPublished) return;
    const newMedia = [...this.props.media];
    newMedia.splice(index, 1);
    this.props.setMedia(newMedia);
  };

  // NEW: Handle opening media editor
  handleEditMedia = (index) => {
    this.setState({ editingMediaIndex: index });
  };

  // NEW: Handle closing media editor
  handleCloseMediaEditor = () => {
    this.setState({ editingMediaIndex: null });
  };

  // NEW: Handle saving edited media
  handleSaveEditedMedia = (editedData) => {
    const { media, setMedia } = this.props;
    const { editingMediaIndex } = this.state;

    if (editingMediaIndex === null || !media[editingMediaIndex]) return;

    const newMedia = [...media];
    newMedia[editingMediaIndex] = {
      ...newMedia[editingMediaIndex],
      ...editedData,
      editData: editedData, // Store edit params for later processing
    };
    setMedia(newMedia);
    this.setState({ editingMediaIndex: null });
  };

  // NEW: Handle First Comment Media Select
  handleFirstCommentMediaSelect = async (e) => {
    if (this.props.isPublished) return;
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const { firstCommentMedia, setFirstCommentMedia } = this.props;

    // Enforce limit 1
    if (firstCommentMedia && firstCommentMedia.length >= 1) {
      toast.error("Only 1 media item allowed for First Comment");
      return;
    }

    const localMedia = await prepareLocalMedia(files);
    // Take only 1
    const toAdd = localMedia.slice(0, 1);
    setFirstCommentMedia([...(firstCommentMedia || []), ...toAdd]);

    // Reset input
    e.target.value = "";
  };

  removeFirstCommentMedia = () => {
    if (this.props.setFirstCommentMedia) {
      this.props.setFirstCommentMedia([]);
    }
  };

  onEmojiClick = (emojiData) => {
    // Insert emoji at cursor position via RichTextEditor API
    if (this.richTextRef.current) {
      this.richTextRef.current.insertAtCursor(emojiData.emoji);
    } else {
      this.props.setPostText(this.props.postText + emojiData.emoji);
    }
    this.setState({ showEmojiPicker: false });
  };

  handlePlaceholderSelect = (key) => {
    const placeholderText = `{${key}}`;
    if (this.richTextRef.current) {
      this.richTextRef.current.insertAtCursor(placeholderText);
    } else {
      // Fallback: append to postText
      this.props.setPostText(this.props.postText + placeholderText);
    }
  };

  handleHashtagSelect = (tags) => {
    // Insert hashtags at cursor position via RichTextEditor API
    if (this.richTextRef.current) {
      this.richTextRef.current.insertAtCursor(" " + tags);
    } else {
      const { postText, setPostText } = this.props;
      const newText =
        postText.endsWith(" ") || postText.endsWith(">")
          ? postText + tags
          : postText + " " + tags;
      setPostText(newText);
    }
    this.setState({ showHashtagManager: false });
    toast.success("Hashtags added!");
  };

  handleCaptionTemplateSelect = (template) => {
    // Insert caption template at cursor position via RichTextEditor API
    if (this.richTextRef.current) {
      const hasContent =
        this.richTextRef.current.getPlainText().trim().length > 0;
      const htmlContent = hasContent
        ? "<br><br>" + template.content
        : template.content;
      this.richTextRef.current.insertHTMLAtCursor(htmlContent);
    } else {
      const { postText, setPostText } = this.props;
      const current = postText || "";
      const newText = current
        ? current + "\n\n" + template.content
        : template.content;
      setPostText(newText);
    }
    this.setState({ showCaptionTemplateManager: false });
    toast.success("Caption template inserted!");

    // Record usage
    try {
      captionTemplateService.recordUsage(template.id);
    } catch (error) {
      logError("Failed to record template usage", error);
    }
  };

  toggleHashtagManager = () => {
    this.setState((prev) => ({ showHashtagManager: !prev.showHashtagManager }));
  };

  insertHash = () => {
    const { postText, setPostText } = this.props;
    setPostText(postText + " #");
  };

  handleAddUrl = async () => {
    const { urlInputValue, urlMediaType } = this.state;
    if (!urlInputValue.trim()) return;
    const newMedia = await createMediaFromUrl(urlInputValue, urlMediaType);
    this.props.setMedia([...this.props.media, newMedia]);
    this.setState({
      showUrlInput: false,
      urlInputValue: "",
    });
  };

  handleLibrarySelect = (selectedAssets) => {
    if (this.props.isPublished) return;
    const { setMedia, media } = this.props;
    // Convert library assets to media format
    const newMedia = selectedAssets.map((asset) => ({
      url: asset.url,
      thumbnailUrl: asset.thumbnailUrl || asset.url,
      type: asset.type || "image",
      name: asset.name,
      size: asset.size,
      width: asset.width,
      height: asset.height,
      // Mark as from library so we don't re-upload
      isFromLibrary: true,
      libraryAssetId: asset.id,
    }));
    setMedia([...media, ...newMedia]);
  };

  handleEnhanceWithAI = () => {
    const { postText } = this.props;
    const plainText = stripHTML(postText);
    if (!plainText || plainText.trim().length === 0) {
      toast.error("Please enter some text first");
      return;
    }
    this.setState({
      showAIModal: true,
      enhancedText: null,
    });
  };

  handleAcceptEnhancedText = (enhancedText) => {
    this.props.setPostText(enhancedText);
    this.setState({
      showAIModal: false,
      enhancedText: null,
    });
    toast.success("Text updated with AI enhancement!");
  };

  handleRegenerateText = async (
    originalText,
    platform,
    options,
    apiKey,
    specificModel,
  ) => {
    this.setState({ isEnhancing: true });
    try {
      const { enhancedText } = await aiService.enhanceText({
        text: originalText,
        platform,
        options,
        specificModel,
      });
      this.setState({
        enhancedText,
        isEnhancing: false,
      });
      return enhancedText;
    } catch (error) {
      logError("Regenerate error", error);
      toast.error(error.message || "Failed to regenerate");
      this.setState({ isEnhancing: false });
      throw error;
    }
  };

  handleCloseAIModal = () => {
    this.setState({
      showAIModal: false,
      enhancedText: null,
      isEnhancing: false,
    });
  };

  handleAIAddMedia = async (url) => {
    const newMedia = await createMediaFromUrl(url, "image");
    this.props.setMedia([...this.props.media, newMedia]);
    toast.success("AI Image added to your post!");
  };

  handleSelectionChange = (text, range) => {
    if (!text || text.trim().length === 0) {
      this.setState({ selectionMenu: null });
      return;
    }

    const rect = range.getBoundingClientRect();

    // Show menu below the selection (standard context menu style)
    // Check if we have valid coordinates
    if (rect.width > 0 && rect.height > 0) {
      this.setState({
        selectionMenu: {
          x: rect.left,
          y: rect.bottom + 8, // Slightly below
          text,
        },
      });
    }
  };

  handleAIAction = async (action, param, isRetry = false) => {
    const { selectionMenu, aiResultModal } = this.state;
    // Use existing originalText if retry, otherwise use selection
    const text = isRetry ? aiResultModal.originalText : selectionMenu?.text;

    if (!text) return;

    // Hide menu, show modal
    this.setState({
      selectionMenu: null,
      aiResultModal: {
        isOpen: true,
        isLoading: true,
        originalText: text,
        resultText: null,
        error: null,
        actionType: action,
        actionParam: param,
      },
    });

    const { activeTab } = this.props;

    try {
      let result = "";

      if (action === "translate") {
        const res = await aiService.translateText(text, param);
        result = res.translatedText;
      } else if (action === "hashtag") {
        const res = await aiService.generateHashtags({
          text,
          platform: activeTab,
          count: 5,
        });
        const tags = res.hashtags
          .map((h) => (h.startsWith("#") ? h : `#${h}`))
          .join(" ");
        // Append hashtags to the original selection
        result = text + "\n\n" + tags;
      } else {
        // Enhance (Rephrase, Tone, Shorten, Expand)
        let options = {};
        switch (action) {
          case "rephrase":
            options = { tone: "standard" };
            break; // Implicit rephrase
          case "tone":
            options = { tone: param };
            break;
          case "shorten":
            options = { length: "shorter" };
            break;
          case "expand":
            options = { length: "longer" };
            break;
          default:
            break;
        }

        const res = await aiService.enhanceText({
          text,
          platform: activeTab,
          options,
          regenerate: isRetry, // Force bypass cache on manual retry
        });
        result = res.enhancedText;
      }

      this.setState((prev) => ({
        aiResultModal: {
          ...prev.aiResultModal,
          isLoading: false,
          resultText: result,
          error: null,
        },
      }));
      if (isRetry) toast.success("Regenerated!");
    } catch (error) {
      logError("[AI Action] Error", error);
      // Show error in modal instead of just toast
      this.setState((prev) => ({
        aiResultModal: {
          ...prev.aiResultModal,
          isLoading: false,
          resultText: null,
          error:
            error.message ||
            "AI service is temporarily unavailable. Please try again.",
        },
      }));
    }
  };

  handleInsertAIResult = () => {
    const { aiResultModal } = this.state;
    if (
      aiResultModal.resultText &&
      !aiResultModal.error &&
      this.richTextRef.current
    ) {
      // Convert Markdown to HTML before inserting
      const html = markdownToHtml(aiResultModal.resultText);
      this.richTextRef.current.replaceSelection(html);
      toast.success("Inserted!");
    }
    this.handleCloseAIResultModal();
  };

  handleSaveHashtagGroup = async () => {
    const { aiResultModal } = this.state;
    const { activeTab } = this.props;

    if (!aiResultModal.resultText) return;

    // Trích xuất chỉ phần hashtags từ result (bỏ qua original text)
    const hashtagMatch = aiResultModal.resultText.match(/#\w+/g);
    if (!hashtagMatch || hashtagMatch.length === 0) {
      toast.error("No hashtags found to save");
      return;
    }

    // Prompt user nhập tên group
    const groupName = window.prompt(
      "Enter hashtag group name:",
      "New hashtag group",
    );
    if (!groupName || !groupName.trim()) return;

    try {
      await hashtagService.createGroup({
        name: groupName.trim(),
        tags: hashtagMatch,
        platform: activeTab || null,
      });
      toast.success("Hashtag group saved successfully!");
    } catch (error) {
      logError("Save group failed", error);
      toast.error("Cannot save hashtag group");
    }
  };
  handleCloseAIResultModal = () => {
    this.setState({
      aiResultModal: {
        isOpen: false,
        isLoading: false,
        originalText: "",
        resultText: null,
        actionType: null,
        actionParam: null,
      },
    });
  };

  render() {
    const {
      postText,
      setPostText,
      media,
      activeTab,
      isUploading,
      placeholder,
      children,
      firstComment,
      setFirstComment,
      firstCommentMedia,
      setFirstCommentMedia,
    } = this.props;
    const {
      showEmojiPicker,
      showUrlInput,
      urlInputValue,
      urlMediaType,
      aiResultModal,
      showFirstCommentInput,
      showHashtagManager,
      showCaptionTemplateManager,
    } = this.state;
    const charCount = stripHTML(postText).length;

    return (
      <div className="flex-1 flex flex-col min-h-0 relative">
        <div className="relative flex flex-col flex-1 overflow-y-auto custom-scrollbar">
          <RichTextEditor
            ref={this.richTextRef}
            initialValue={postText}
            onChange={(html) => setPostText(html)}
            placeholder={placeholder || "What's on your mind?"}
            onSelectionChange={this.handleSelectionChange}
            enablePlaceholderHighlight={true}
          />

          {/* Floating Context Menu */}
          {this.state.selectionMenu && (
            <FloatingAIMenu
              position={this.state.selectionMenu}
              onAction={this.handleAIAction}
              onClose={() => this.setState({ selectionMenu: null })}
            />
          )}

          {/* AI Result Preview Modal */}
          <AIResultPreviewModal
            isOpen={aiResultModal.isOpen}
            isLoading={aiResultModal.isLoading}
            originalText={aiResultModal.originalText}
            resultText={aiResultModal.resultText}
            error={aiResultModal.error}
            actionType={aiResultModal.actionType}
            title={
              aiResultModal.actionType === "rephrase"
                ? "Rephrase Result"
                : aiResultModal.actionType === "translate"
                  ? `Translate to ${aiResultModal.actionParam}`
                  : aiResultModal.actionType === "hashtag"
                    ? "Generated Hashtags"
                    : "AI Enhanced Result"
            }
            onInsert={this.handleInsertAIResult}
            onRegenerate={() =>
              this.handleAIAction(
                aiResultModal.actionType,
                aiResultModal.actionParam,
                true,
              )
            }
            onClose={this.handleCloseAIResultModal}
            onSaveGroup={
              aiResultModal.actionType === "hashtag"
                ? this.handleSaveHashtagGroup
                : undefined
            }
          />

          {/* Editor Floating Actions (Bottom Right) */}
          <div className="absolute bottom-3 right-4 flex items-center gap-2 z-10">
            <div className="relative">
              <button
                onClick={() => this.setState({ showPlaceholderPicker: true })}
                className="p-2 rounded-md transition-all text-text-muted hover:bg-secondary/10 hover:text-slate-900"
                title="Insert Variable"
              >
                <HiCommandLine size={20} />
              </button>
            </div>
            <div className="relative">
              <button
                onClick={() =>
                  this.setState({
                    showHashtagManager: !showHashtagManager,
                    showEmojiPicker: false,
                    showCaptionTemplateManager: false,
                  })
                }
                className={cn(
                  "p-2 rounded-md transition-all",
                  this.state.showHashtagManager
                    ? "bg-slate-100 text-slate-900 ring-2 ring-slate-900/10"
                    : "text-text-muted hover:bg-secondary/10 hover:text-slate-900",
                )}
                title="Hashtag Manager"
              >
                <HiHashtag size={20} />
              </button>
            </div>
            <div className="relative">
              <button
                onClick={() =>
                  this.setState({
                    showCaptionTemplateManager: !showCaptionTemplateManager,
                  })
                }
                className={cn(
                  "p-2 rounded-md transition-all",
                  this.state.showCaptionTemplateManager
                    ? "bg-slate-100 text-slate-900 ring-2 ring-slate-900/10"
                    : "text-text-muted hover:bg-secondary/10 hover:text-slate-900",
                )}
                title="Caption Templates"
              >
                <HiDocumentText size={20} />
              </button>
              {/* CaptionTemplateManager moved to root */}
            </div>
            <div className="relative">
              <button
                onClick={() =>
                  this.setState({
                    showEmojiPicker: !showEmojiPicker,
                    showHashtagManager: false,
                    showCaptionTemplateManager: false,
                  })
                }
                className={cn(
                  "p-2 rounded-md transition-all",
                  showEmojiPicker
                    ? "bg-slate-100 text-slate-900 ring-2 ring-slate-900/10"
                    : "text-text-muted hover:bg-secondary/10 hover:text-slate-900",
                )}
                title="Add Emoji"
              >
                <HiFaceSmile size={20} />
              </button>
              {showEmojiPicker && (
                <div className="absolute bottom-10 right-0 z-50 shadow-xl rounded-lg">
                  <EmojiPicker
                    onEmojiClick={this.onEmojiClick}
                    width={300}
                    height={400}
                  />
                </div>
              )}
            </div>
          </div>

          {children}

          {/* First Comment Section - Hiện với tất cả platforms */}
          {(() => {
            // Check if FB/IG accounts are selected (for tab original)
            const hasFacebookOrInstagram = this.props.selectedAccounts?.some(
              (acc) =>
                acc.provider === "facebook_page" ||
                acc.provider === "instagram_business",
            );
            const shouldShowFirstComment =
              (activeTab === "facebook" ||
                activeTab === "instagram" ||
                activeTab === "google" ||
                activeTab === "tiktok" ||
                (activeTab === "original" && hasFacebookOrInstagram)) &&
              setFirstComment;

            if (!shouldShowFirstComment) return null;

            const charCount = firstComment?.length || 0;
            const isWarning = charCount > 2000;
            const isError = charCount > 2200;

            return (
              <div className="px-3 py-2 border-t border-border/50">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() =>
                      this.setState((prev) => ({
                        showFirstCommentInput: !prev.showFirstCommentInput,
                      }))
                    }
                    className={cn(
                      "flex items-center gap-2 text-sm transition-colors",
                      showFirstCommentInput || firstComment
                        ? "text-slate-900"
                        : "text-text-muted hover:text-text-main",
                    )}
                  >
                    <HiChatBubbleBottomCenterText size={16} />
                    {showFirstCommentInput || firstComment
                      ? "First Comment"
                      : "Add First Comment"}
                  </button>

                  {/* Clear button */}
                  {firstComment && (
                    <button
                      type="button"
                      onClick={() => {
                        setFirstComment("");
                        this.setState({ showFirstCommentInput: false });
                      }}
                      className="text-text-muted hover:text-red-500 p-1 transition-colors"
                      title="Clear first comment"
                    >
                      <HiXMark size={16} />
                    </button>
                  )}
                </div>

                {(showFirstCommentInput || firstComment) && (
                  <div className="mt-2">
                    <PlaceholderInput
                      value={firstComment || ""}
                      onChange={(val) => setFirstComment(val)}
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
                        {/* Media Upload Button */}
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
                                onChange={this.handleFirstCommentMediaSelect}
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
                        {charCount}/2200
                      </span>
                    </div>

                    {/* First Comment Media Preview */}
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
                              onClick={this.removeFirstCommentMedia}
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
          })()}

          <MediaUploader
            media={media}
            onRemoveMedia={this.removeMedia}
            onEditMedia={this.handleEditMedia}
            isUploading={isUploading}
            disabled={this.props.isPublished}
          />

          {/* Media Editor Modal */}
          {this.state.editingMediaIndex !== null &&
            media[this.state.editingMediaIndex] && (
              <MediaEditorModal
                isOpen={true}
                media={media[this.state.editingMediaIndex]}
                onClose={this.handleCloseMediaEditor}
                onSave={this.handleSaveEditedMedia}
              />
            )}
        </div>

        <EditorToolbar
          onFileSelect={this.handleFileSelect}
          onShowUrlInput={() => this.setState({ showUrlInput: true })}
          onInsertHash={this.toggleHashtagManager}
          onEnhanceWithAI={this.handleEnhanceWithAI}
          onLibrarySelect={this.handleLibrarySelect}
          postText={postText}
          charCount={charCount}
          isUploading={isUploading}
          isStory={false}
          disabled={this.props.isPublished}
        />

        <UrlInputModal
          isOpen={showUrlInput}
          urlValue={urlInputValue}
          setUrlValue={(val) => this.setState({ urlInputValue: val })}
          mediaType={urlMediaType}
          setMediaType={(val) => this.setState({ urlMediaType: val })}
          onAdd={this.handleAddUrl}
          onClose={() =>
            this.setState({ showUrlInput: false, urlInputValue: "" })
          }
        />

        {/* Hashtag Manager Modal */}
        {this.state.showHashtagManager && (
          <HashtagManager
            platform={activeTab}
            onSelect={this.handleHashtagSelect}
            onClose={() => this.setState({ showHashtagManager: false })}
          />
        )}

        {/* Main AI Modal */}
        {this.state.showAIModal && (
          <AIEnhanceModal
            isOpen={this.state.showAIModal}
            originalText={postText}
            enhancedText={this.state.enhancedText}
            platform={activeTab}
            isLoading={this.state.isEnhancing}
            onClose={this.handleCloseAIModal}
            onAccept={this.handleAcceptEnhancedText}
            onRegenerate={this.handleRegenerateText}
            onAddMedia={this.handleAIAddMedia}
          />
        )}

        {/* Caption Template Manager Modal */}
        {showCaptionTemplateManager &&
          createPortal(
            <div className="relative z-[9999]">
              <CaptionTemplateManager
                platform={activeTab}
                onSelect={this.handleCaptionTemplateSelect}
                onClose={() =>
                  this.setState({ showCaptionTemplateManager: false })
                }
              />
            </div>,
            document.body,
          )}

        {/* Placeholder Picker Modal */}
        <PlaceholderPicker
          isOpen={this.state.showPlaceholderPicker}
          onClose={() => this.setState({ showPlaceholderPicker: false })}
          onSelect={this.handlePlaceholderSelect}
        />
      </div>
    );
  }
}

export default BaseEditor;
