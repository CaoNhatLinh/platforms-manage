import React, { Component } from "react";
import { toast } from "react-hot-toast";
import {
  HiFaceSmile,
  HiHashtag,
  HiSparkles,
  HiDocumentText,
  HiCommandLine,
} from "react-icons/hi2";
import EmojiPicker from "emoji-picker-react";

import RichTextEditor from "@/shared/components/RichTextEditor/RichTextEditor";
import FloatingAIMenu from "./FloatingAIMenu";
import AIResultPreviewModal from "../modals/AIResultPreviewModal";
import HashtagManager from "./HashtagManager";
import CaptionTemplateManager from "./CaptionTemplateManager";
import PlaceholderPicker from "@/shared/components/ui/PlaceholderPicker";

import { aiService } from "@/shared/services/aiService";
import captionTemplateService from "@/shared/services/captionTemplateService";
import { cn } from "@/shared/utils/uiUtils";
import { logError } from "@/shared/utils/logger";

const markdownToHtml = (text) => {
  if (!text) return "";
  return text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/(?:\r\n|\r|\n)/g, "<br>");
};

class SmartCaptionEditor extends Component {
  constructor(props) {
    super(props);
    this.state = {
      showEmojiPicker: false,
      showHashtagManager: false,
      showCaptionTemplateManager: false,
      showPlaceholderPicker: false,
      selectionMenu: null,
      aiResultModal: {
        isOpen: false,
        isLoading: false,
        originalText: "",
        resultText: null,
        actionType: null,
        actionParam: null,
      },
      isEnhancing: false,
    };
    this.richTextRef = React.createRef();
  }

  // ============ SELECTION & AI MENU ============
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
          y: rect.bottom + 8,
          text,
        },
      });
    }
  };

  handleAIAction = async (action, param) => {
    const { selectionMenu } = this.state;
    const text = selectionMenu?.text;
    if (!text) return;

    this.setState({
      selectionMenu: null,
      aiResultModal: {
        isOpen: true,
        isLoading: true,
        originalText: text,
        resultText: null,
        actionType: action,
        actionParam: param,
      },
    });

    const { platform } = this.props;

    try {
      let result = "";

      if (action === "translate") {
        const res = await aiService.translateText(text, param);
        if (res.success) {
          result = res.data.translatedText;
        } else {
          throw new Error(res.message || "Translation failed");
        }
      } else if (action === "hashtag") {
        const res = await aiService.generateHashtags({
          text,
          platform,
          count: 5,
        });
        if (res.success) {
          const tags = res.data.hashtags
            .map((h) => (h.startsWith("#") ? h : `#${h}`))
            .join(" ");
          result = text + "\n\n" + tags;
        } else {
          throw new Error(res.message || "Hashtag generation failed");
        }
      } else {
        let options = {};
        switch (action) {
          case "rephrase":
            options = { tone: "standard" };
            break;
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

        // Call AI Service expecting object return
        const res = await aiService.enhanceText({
          text,
          platform: platform || "facebook",
          options,
        });
        if (res.success) {
          result = res.data.enhancedText;
        } else {
          throw new Error(res.message || "Text enhancement failed");
        }
      }

      this.setState((prev) => ({
        aiResultModal: {
          ...prev.aiResultModal,
          isLoading: false,
          resultText: result,
        },
      }));
    } catch (error) {
      logError("Error", error);
      toast.error("AI Generation failed");
      this.setState((prev) => ({
        aiResultModal: {
          ...prev.aiResultModal,
          isLoading: false,
          resultText: "Error generating text. Please try again.",
        },
      }));
    }
  };

  handleCloseAIResultModal = () => {
    this.setState({
      aiResultModal: {
        isOpen: false,
        isLoading: false,
        originalText: "",
        resultText: null,
      },
    });
  };

  handleInsertAIResult = () => {
    const { aiResultModal } = this.state;
    if (aiResultModal.resultText && this.richTextRef.current) {
      const html = markdownToHtml(aiResultModal.resultText);
      this.richTextRef.current.replaceSelection(html);
      toast.success("Inserted!");
    }
    this.handleCloseAIResultModal();
  };

  handleRegenerateText = async () => {
    const { aiResultModal } = this.state;
    const { platform } = this.props;

    if (!aiResultModal.originalText) return;

    this.setState((prev) => ({
      aiResultModal: {
        ...prev.aiResultModal,
        isLoading: true,
        resultText: null,
        error: null,
      },
    }));

    try {
      let result = "";
      const { actionType, actionParam, originalText } = aiResultModal;

      if (actionType === "translate") {
        const res = await aiService.translateText(originalText, actionParam);
        if (res.success) {
          result = res.data.translatedText;
        } else {
          throw new Error(res.message || "Translation failed");
        }
      } else if (actionType === "hashtag") {
        const res = await aiService.generateHashtags({
          text: originalText,
          platform,
          count: 5,
        });
        if (res.success) {
          const tags = res.data.hashtags
            .map((h) => (h.startsWith("#") ? h : `#${h}`))
            .join(" ");
          result = originalText + "\n\n" + tags;
        } else {
          throw new Error(res.message || "Hashtag generation failed");
        }
      } else {
        let options = {};
        switch (actionType) {
          case "rephrase":
            options = { tone: "standard" };
            break;
          case "tone":
            options = { tone: actionParam };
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
          text: originalText,
          platform: platform || "facebook",
          options,
          regenerate: true, // Force bypass cache on manual retry
        });
        if (res.success) {
          result = res.data.enhancedText;
        } else {
          throw new Error(res.message || "Text enhancement failed");
        }
      }

      this.setState((prev) => ({
        aiResultModal: {
          ...prev.aiResultModal,
          isLoading: false,
          resultText: result,
        },
      }));
      toast.success("Regenerated!");
    } catch (error) {
      logError("[Regenerate] Error", error);
      this.setState((prev) => ({
        aiResultModal: {
          ...prev.aiResultModal,
          isLoading: false,
          error: error.message || "Failed to regenerate text",
        },
      }));
    }
  };

  // ============ TOOLS ============
  onEmojiClick = (emojiData) => {
    // Insert emoji at cursor position via RichTextEditor API
    if (this.richTextRef.current) {
      this.richTextRef.current.insertAtCursor(emojiData.emoji);
    } else {
      const { value, onChange } = this.props;
      onChange((value || "") + emojiData.emoji);
    }
    this.setState({ showEmojiPicker: false });
  };

  handleHashtagSelect = (tags) => {
    // Insert hashtags at cursor position via RichTextEditor API
    if (this.richTextRef.current) {
      this.richTextRef.current.insertAtCursor(" " + tags);
    } else {
      const { value, onChange } = this.props;
      const current = value || "";
      const newText = current.endsWith(" ")
        ? current + tags
        : current + " " + tags;
      onChange(newText);
    }
    this.setState({ showHashtagManager: false });
    toast.success("Hashtags added!");
  };

  handlePlaceholderSelect = (key) => {
    const placeholderText = `{${key}}`;
    if (this.richTextRef.current) {
      this.richTextRef.current.insertAtCursor(placeholderText);
    } else {
      const { value, onChange } = this.props;
      onChange((value || "") + placeholderText);
    }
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
      const { value, onChange } = this.props;
      const current = value || "";
      const newText = current
        ? current + "\n\n" + template.content
        : template.content;
      onChange(newText);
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

  handleAiEnhanceClick = async () => {
    const { value, onChange, platform } = this.props;
    if (!value || !value.trim()) {
      toast.error("Please enter some text first");
      return;
    }

    this.setState({ isEnhancing: true });
    try {
      const res = await aiService.enhanceText({
        text: value,
        platform: platform || "facebook",
        options: { tone: "engaging" },
      });

      if (res && res.success && res.data.enhancedText) {
        const formatted = markdownToHtml(res.data.enhancedText);
        onChange(res.data.enhancedText); // Keep parent in sync

        // Force UI update
        if (this.richTextRef.current) {
          this.richTextRef.current.setContent(formatted);
        }

        toast.success("Text enhanced!");
      }
    } catch (error) {
      logError("Error", error);
      toast.error("Failed to enhance text");
    } finally {
      this.setState({ isEnhancing: false });
    }
  };

  render() {
    const {
      value,
      onChange,
      platform,
      placeholder,
      className,
      minHeight = "150px",
    } = this.props;
    const {
      showEmojiPicker,
      showHashtagManager,
      showCaptionTemplateManager,
      showPlaceholderPicker,
      selectionMenu,
      aiResultModal,
      isEnhancing,
    } = this.state;

    return (
      <div
        className={cn(
          "relative bg-white border border-slate-200 rounded-md flex flex-col group focus-within:ring-2 focus-within:ring-blue-500/20 transition-all",
          className,
        )}
      >
        {/* Editor Area */}
        <div className="flex-1 overflow-hidden rounded-t-lg bg-slate-50 relative">
          <RichTextEditor
            ref={this.richTextRef}
            value={value}
            onChange={onChange}
            placeholder={placeholder || "Write something..."}
            minHeight={minHeight}
            onSelectionChange={this.handleSelectionChange}
            className="bg-transparent"
          />

          {/* Floating AI Menu */}
          <FloatingAIMenu
            position={selectionMenu}
            onAction={this.handleAIAction}
            onClose={() => this.setState({ selectionMenu: null })}
          />
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between px-2 py-1.5 border-t border-slate-100 bg-white rounded-b-lg">
          <div className="flex items-center gap-1">
            {/* Emoji */}
            <div className="relative">
              <button
                onClick={() =>
                  this.setState({
                    showEmojiPicker: !showEmojiPicker,
                    showHashtagManager: false,
                    showCaptionTemplateManager: false,
                  })
                }
                className="p-1.5 text-slate-400 hover:text-yellow-500 hover:bg-yellow-50 rounded-md transition-colors"
                title="Emoji"
              >
                <HiFaceSmile size={18} />
              </button>
              {showEmojiPicker && (
                <div className="absolute bottom-10 left-0 z-50 shadow-xl rounded-md">
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => this.setState({ showEmojiPicker: false })}
                  />
                  <div className="relative z-50">
                    <EmojiPicker
                      onEmojiClick={this.onEmojiClick}
                      width={300}
                      height={400}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Hashtag */}
            <div className="relative">
              <button
                onClick={() =>
                  this.setState({
                    showHashtagManager: !showHashtagManager,
                    showEmojiPicker: false,
                    showCaptionTemplateManager: false,
                  })
                }
                className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-md transition-colors"
                title="Hashtags"
              >
                <HiHashtag size={18} />
              </button>
              {showHashtagManager && (
                <div className="absolute bottom-10 left-0 z-50 w-64 shadow-xl">
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => this.setState({ showHashtagManager: false })}
                  />
                  <div className="relative z-50 bg-white rounded-md border border-slate-200">
                    <HashtagManager
                      platform={platform}
                      onSelect={this.handleHashtagSelect}
                      onClose={() =>
                        this.setState({ showHashtagManager: false })
                      }
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Placeholder / Variables */}
            <button
              onClick={() => this.setState({ showPlaceholderPicker: true })}
              className="p-1.5 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 rounded-md transition-colors"
              title="Insert Variable"
            >
              <HiCommandLine size={18} />
            </button>

            {/* Caption Templates */}
            <div className="relative">
              <button
                onClick={() =>
                  this.setState({
                    showCaptionTemplateManager: !showCaptionTemplateManager,
                    showEmojiPicker: false,
                    showHashtagManager: false,
                  })
                }
                className="p-1.5 text-slate-400 hover:text-purple-500 hover:bg-purple-50 rounded-md transition-colors"
                title="Caption Templates"
              >
                <HiDocumentText size={18} />
              </button>
              {showCaptionTemplateManager && (
                <div className="absolute bottom-10 left-0 z-50 w-64 shadow-xl">
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() =>
                      this.setState({ showCaptionTemplateManager: false })
                    }
                  />
                  <div className="relative z-50 bg-white rounded-md border border-slate-200">
                    <CaptionTemplateManager
                      platform={platform}
                      onSelect={this.handleCaptionTemplateSelect}
                      onClose={() =>
                        this.setState({ showCaptionTemplateManager: false })
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
          <button
            onClick={this.handleAiEnhanceClick}
            disabled={isEnhancing}
            className="flex items-center gap-1.5 px-3 py-1 bg-primary text-primary-foreground text-xs font-bold rounded-full hover:bg-primary-hover hover:shadow-lg hover:shadow-primary/20 transition-all disabled:opacity-50"
          >
            <HiSparkles size={14} />
            {isEnhancing ? "Enhancing..." : "Enhance"}
          </button>
        </div>

        {/* Placeholder Picker Modal */}
        <PlaceholderPicker
          isOpen={showPlaceholderPicker}
          onClose={() => this.setState({ showPlaceholderPicker: false })}
          onSelect={this.handlePlaceholderSelect}
        />

        {/* AI Result Modal */}
        <AIResultPreviewModal
          isOpen={aiResultModal.isOpen}
          isLoading={aiResultModal.isLoading}
          originalText={aiResultModal.originalText}
          resultText={aiResultModal.resultText}
          onClose={this.handleCloseAIResultModal}
          onInsert={this.handleInsertAIResult}
          onRegenerate={this.handleRegenerateText}
          platform={platform}
          actionType={aiResultModal.actionType}
        />
      </div>
    );
  }
}

export default SmartCaptionEditor;
