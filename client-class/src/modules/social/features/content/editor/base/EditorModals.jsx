import React from "react";
import { createPortal } from "react-dom";

import PlaceholderPicker from "../../../shared/ui/PlaceholderPicker";
import MediaEditorModal from "../../media/editors/MediaEditorModal";
import AIEnhanceModal from "../../../settings/ai/AIEnhanceModal";
import AIResultPreviewModal from "../../../settings/ai/AIResultPreviewModal";
import UrlInputModal from "../../../posts/post/modals/UrlInputModal";
import CaptionTemplateManager from "../caption/CaptionTemplateManager";
import HashtagManager from "../hashtag/HashtagManager";
import { getAIResultTitle } from "./baseEditorAIActions";

const EditorModals = ({
  // URL input
  showUrlInput,
  urlInputValue,
  urlMediaType,
  onSetUrlValue,
  onSetUrlMediaType,
  onAddUrl,
  onCloseUrlInput,
  // Hashtag
  showHashtagManager,
  activeTab,
  onHashtagSelect,
  onCloseHashtag,
  // AI Enhance
  showAIModal,
  postText,
  enhancedText,
  isEnhancing,
  onCloseAIModal,
  onAcceptEnhancedText,
  onRegenerateText,
  onAIAddMedia,
  // AI Result Preview
  aiResultModal,
  onInsertAIResult,
  onAIAction,
  onCloseAIResultModal,
  onSaveHashtagGroup,
  // Caption Template
  showCaptionTemplateManager,
  onCaptionTemplateSelect,
  onCloseCaptionTemplate,
  // Placeholder
  showPlaceholderPicker,
  onClosePlaceholder,
  onPlaceholderSelect,
  // Media Editor
  editingMedia,
  onCloseMediaEditor,
  onSaveEditedMedia,
}) => (
  <>
    <AIResultPreviewModal
      isOpen={aiResultModal.isOpen}
      isLoading={aiResultModal.isLoading}
      originalText={aiResultModal.originalText}
      resultText={aiResultModal.resultText}
      error={aiResultModal.error}
      actionType={aiResultModal.actionType}
      title={getAIResultTitle(aiResultModal.actionType, aiResultModal.actionParam)}
      onInsert={onInsertAIResult}
      onRegenerate={() =>
        onAIAction(aiResultModal.actionType, aiResultModal.actionParam, true)
      }
      onClose={onCloseAIResultModal}
      onSaveGroup={
        aiResultModal.actionType === "hashtag" ? onSaveHashtagGroup : undefined
      }
    />

    <UrlInputModal
      isOpen={showUrlInput}
      urlValue={urlInputValue}
      setUrlValue={onSetUrlValue}
      mediaType={urlMediaType}
      setMediaType={onSetUrlMediaType}
      onAdd={onAddUrl}
      onClose={onCloseUrlInput}
    />

    {showHashtagManager && (
      <HashtagManager
        platform={activeTab}
        onSelect={onHashtagSelect}
        onClose={onCloseHashtag}
      />
    )}

    {showAIModal && (
      <AIEnhanceModal
        isOpen={showAIModal}
        originalText={postText}
        enhancedText={enhancedText}
        platform={activeTab}
        isLoading={isEnhancing}
        onClose={onCloseAIModal}
        onAccept={onAcceptEnhancedText}
        onRegenerate={onRegenerateText}
        onAddMedia={onAIAddMedia}
      />
    )}

    {showCaptionTemplateManager &&
      createPortal(
        <div className="relative z-[9999]">
          <CaptionTemplateManager
            platform={activeTab}
            onSelect={onCaptionTemplateSelect}
            onClose={onCloseCaptionTemplate}
          />
        </div>,
        document.body,
      )}

    {editingMedia && (
      <MediaEditorModal
        isOpen={true}
        media={editingMedia}
        onClose={onCloseMediaEditor}
        onSave={onSaveEditedMedia}
      />
    )}

    <PlaceholderPicker
      isOpen={showPlaceholderPicker}
      onClose={onClosePlaceholder}
      onSelect={onPlaceholderSelect}
    />
  </>
);

export default EditorModals;
