import React from "react";

import { toast } from "react-hot-toast";

import { aiService } from "../../../../services/aiService";
import captionTemplateService from "../../../../services/captionTemplateService";
import RichTextEditor from "./RichTextEditor";
import { stripHTML } from "../../../../utils/textUtils";
import { logError } from "../../../../utils/logger";
import { createMediaFromUrl, prepareLocalMedia } from "../../../../utils/mediaUtils";

import MediaUploader from "../../media/upload/MediaUploader";
import EditorToolbar from "../toolbar/EditorToolbar";
import FloatingAIMenu from "../toolbar/FloatingAIMenu";
import FirstCommentSection from "./FirstCommentSection";
import EditorQuickInsertBar from "./EditorQuickInsertBar";
import EditorModals from "./EditorModals";
import {
  executeAIAction,
  insertAIResult,
  saveHashtagGroup,
} from "./baseEditorAIActions";

const SELECTION_MENU_OFFSET = 8;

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
      actionType: null,
      actionParam: null,
      },
      editingMediaIndex: null,
      showPlaceholderPicker: false,
    };
    this.richTextRef = React.createRef();
  }

  handleFileSelect = async (files) => {
    if (this.props.isPublished) return;
    const { setMedia, media } = this.props;
    const localMedia = await prepareLocalMedia(files);
    setMedia([...media, ...localMedia]);
  };

  handleRemoveMedia = (index) => {
    if (this.props.isPublished) return;
    const newMedia = [...this.props.media];
    newMedia.splice(index, 1);
    this.props.setMedia(newMedia);
  };

  handleEditMedia = (index) => {
    this.setState({ editingMediaIndex: index });
  };

  handleCloseMediaEditor = () => {
    this.setState({ editingMediaIndex: null });
  };

  handleSaveEditedMedia = (editedData) => {
    const { media, setMedia } = this.props;
    const { editingMediaIndex } = this.state;

    if (editingMediaIndex === null || !media[editingMediaIndex]) return;

    const newMedia = [...media];
    newMedia[editingMediaIndex] = {
      ...newMedia[editingMediaIndex],
      ...editedData,
      editData: editedData,
    };
    setMedia(newMedia);
    this.setState({ editingMediaIndex: null });
  };

  onEmojiClick = (emojiData) => {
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
      this.props.setPostText(this.props.postText + placeholderText);
    }
  };

  handleHashtagSelect = (tags) => {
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

    try {
      captionTemplateService.recordUsage(template.id);
    } catch (error) {
      logError("Failed to record template usage", error);
    }
  };

  toggleHashtagManager = () => {
    this.setState((prev) => ({ showHashtagManager: !prev.showHashtagManager }));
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
    const newMedia = selectedAssets.map((asset) => ({
      url: asset.url,
      thumbnailUrl: asset.thumbnailUrl || asset.url,
      type: asset.type || "image",
      name: asset.name,
      size: asset.size,
      width: asset.width,
      height: asset.height,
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

    if (rect.width > 0 && rect.height > 0) {
      this.setState({
        selectionMenu: {
          x: rect.left,
          y: rect.bottom + SELECTION_MENU_OFFSET,
          text,
        },
      });
    }
  };

  handleAIAction = async (action, param, isRetry = false) => {
    const { selectionMenu, aiResultModal } = this.state;
    const text = isRetry ? aiResultModal.originalText : selectionMenu?.text;

    if (!text) return;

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

    const { result, error } = await executeAIAction(
      action,
      param,
      text,
      this.props.activeTab,
      isRetry,
    );

    this.setState((prev) => ({
      aiResultModal: {
        ...prev.aiResultModal,
        isLoading: false,
        resultText: result,
        error,
      },
    }));
    if (isRetry && result) toast.success("Regenerated!");
  };

  handleInsertAIResult = () => {
    const { aiResultModal } = this.state;
    if (!aiResultModal.error) {
      insertAIResult(aiResultModal.resultText, this.richTextRef);
    }
    this.handleCloseAIResultModal();
  };

  handleSaveHashtagGroup = async () => {
    await saveHashtagGroup(
      this.state.aiResultModal.resultText,
      this.props.activeTab,
    );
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

  handlePostTextChange = (html) => {
    this.props.setPostText(html);
  };

  handleCloseSelectionMenu = () => {
    this.setState({ selectionMenu: null });
  };

  handleOpenPlaceholderPicker = () => {
    this.setState({ showPlaceholderPicker: true });
  };

  handleCloseHashtagManager = () => {
    this.setState({ showHashtagManager: false });
  };

  handleClosePlaceholderPicker = () => {
    this.setState({ showPlaceholderPicker: false });
  };

  handleToggleHashtag = () => {
    this.setState((prev) => ({
      showHashtagManager: !prev.showHashtagManager,
      showEmojiPicker: false,
      showCaptionTemplateManager: false,
    }));
  };

  handleToggleCaptionTemplate = () => {
    this.setState((prev) => ({
      showCaptionTemplateManager: !prev.showCaptionTemplateManager,
    }));
  };

  handleToggleEmoji = () => {
    this.setState((prev) => ({
      showEmojiPicker: !prev.showEmojiPicker,
      showHashtagManager: false,
      showCaptionTemplateManager: false,
    }));
  };

  render() {
    const {
      postText,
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
      showHashtagManager,
      showCaptionTemplateManager,
    } = this.state;
    const charCount = stripHTML(postText).length;
    const editingMedia =
      this.state.editingMediaIndex !== null
        ? media[this.state.editingMediaIndex]
        : null;

    return (
      <div className="flex-1 flex flex-col min-h-0 relative">
        <div className="relative flex flex-col flex-1 overflow-y-auto custom-scrollbar">
          <RichTextEditor
            ref={this.richTextRef}
            initialValue={postText}
            onChange={this.handlePostTextChange}
            placeholder={placeholder || "What's on your mind?"}
            onSelectionChange={this.handleSelectionChange}
            enablePlaceholderHighlight={true}
          />

          {this.state.selectionMenu && (
            <FloatingAIMenu
              position={this.state.selectionMenu}
              onAction={this.handleAIAction}
              onClose={this.handleCloseSelectionMenu}
            />
          )}

          <EditorQuickInsertBar
            showHashtagManager={showHashtagManager}
            showCaptionTemplateManager={showCaptionTemplateManager}
            showEmojiPicker={showEmojiPicker}
            onToggleHashtag={this.handleToggleHashtag}
            onToggleCaptionTemplate={this.handleToggleCaptionTemplate}
            onToggleEmoji={this.handleToggleEmoji}
            onOpenPlaceholder={this.handleOpenPlaceholderPicker}
            onEmojiClick={this.onEmojiClick}
          />

          {children}

          <FirstCommentSection
            activeTab={activeTab}
            selectedAccounts={this.props.selectedAccounts}
            firstComment={firstComment}
            setFirstComment={setFirstComment}
            firstCommentMedia={firstCommentMedia}
            setFirstCommentMedia={setFirstCommentMedia}
            isPublished={this.props.isPublished}
          />

          <MediaUploader
            media={media}
            onRemoveMedia={this.handleRemoveMedia}
            onEditMedia={this.handleEditMedia}
            isUploading={isUploading}
            disabled={this.props.isPublished}
          />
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

        <EditorModals
          showUrlInput={this.state.showUrlInput}
          urlInputValue={this.state.urlInputValue}
          urlMediaType={this.state.urlMediaType}
          onSetUrlValue={(val) => this.setState({ urlInputValue: val })}
          onSetUrlMediaType={(val) => this.setState({ urlMediaType: val })}
          onAddUrl={this.handleAddUrl}
          onCloseUrlInput={() => this.setState({ showUrlInput: false, urlInputValue: "" })}
          showHashtagManager={showHashtagManager}
          activeTab={activeTab}
          onHashtagSelect={this.handleHashtagSelect}
          onCloseHashtag={this.handleCloseHashtagManager}
          showAIModal={this.state.showAIModal}
          postText={postText}
          enhancedText={this.state.enhancedText}
          isEnhancing={this.state.isEnhancing}
          onCloseAIModal={this.handleCloseAIModal}
          onAcceptEnhancedText={this.handleAcceptEnhancedText}
          onRegenerateText={this.handleRegenerateText}
          onAIAddMedia={this.handleAIAddMedia}
          aiResultModal={this.state.aiResultModal}
          onInsertAIResult={this.handleInsertAIResult}
          onAIAction={this.handleAIAction}
          onCloseAIResultModal={this.handleCloseAIResultModal}
          onSaveHashtagGroup={this.handleSaveHashtagGroup}
          showCaptionTemplateManager={showCaptionTemplateManager}
          onCaptionTemplateSelect={this.handleCaptionTemplateSelect}
          onCloseCaptionTemplate={() => this.setState({ showCaptionTemplateManager: false })}
          showPlaceholderPicker={this.state.showPlaceholderPicker}
          onClosePlaceholder={this.handleClosePlaceholderPicker}
          onPlaceholderSelect={this.handlePlaceholderSelect}
          editingMedia={editingMedia}
          onCloseMediaEditor={this.handleCloseMediaEditor}
          onSaveEditedMedia={this.handleSaveEditedMedia}
        />
      </div>
    );
  }
}

export default BaseEditor;
