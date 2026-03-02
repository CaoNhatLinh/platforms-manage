import React, { Component } from "react";
import {
  HiXMark,
  HiDocumentDuplicate,
  HiArrowPath,
  HiCheckCircle,
  HiSparkles,
  HiChevronLeft,
  HiChevronRight,
  HiCog6Tooth,
  HiExclamationTriangle,
  HiPlus,
  HiGlobeAlt,
  HiChevronDown,
  HiPencil,
  HiAdjustmentsHorizontal,
  HiBars2,
  HiBars3BottomLeft,
  HiHashtag,
} from "react-icons/hi2";
import { toast } from "react-hot-toast";
import { aiService } from "@/shared/services/aiService";
import { markdownToHtml } from "@/shared/utils/markdownToHtml";
import {
  AI_TONE_OPTIONS,
  AI_LENGTH_OPTIONS,
  AI_EMOJI_OPTIONS,
  AI_CTA_OPTIONS,
  AI_DEFAULT_OPTIONS,
} from "@/shared/config/ai.config";
import { cn } from "@/shared/utils/uiUtils";
import { logError } from "@/shared/utils/logger";

class AIEnhanceModal extends Component {
  constructor(props) {
    super(props);
    const savedSettings = JSON.parse(
      localStorage.getItem("ai_settings") || "{}",
    );
    this.state = {
      versions: [],
      currentIndex: 0,
      copied: false,
      isEnhancing: false,
      quotaError: null,
      options: {
        ...AI_DEFAULT_OPTIONS,
        ...savedSettings,
      },
      activeTab: "text", // 'text' | 'image'
      isGeneratingImage: false,
      isImprovingPrompt: false,
      generatedImages: [],
      referenceImages: [], // Array of { file, preview }
      imagePrompt: "",
      lastImageSeed: null,
      selection: null, // { start, end, text }
      showFloatingMenu: false,
      floatingMenuPosition: { top: 0, left: 0 },
    };
  }

  componentDidMount() {
    this.fetchAIConfig();
  }

  fetchAIConfig = async () => {
    try {
      const result = await aiService.getConfig();
      const config = result.data || {};

      if (config.defaultOptions) {
        this.setState((prevState) => ({
          options: { ...prevState.options, ...config.defaultOptions },
        }));
      }
    } catch (error) {
      logError("Error fetching AI config", error);
    }
  };

  handleEnhance = async (isRegenerate = false) => {
    const { originalText, platform } = this.props;
    const { options } = this.state;

    this.setState({ isEnhancing: true, quotaError: null });

    try {
      // Thêm regenerate: true khi regenerate để lấy kết quả mới
      const requestOptions = isRegenerate
        ? { ...options, regenerate: true }
        : options;

      const { enhancedText } = await aiService.enhanceText({
        text: originalText,
        platform,
        options: requestOptions,
      });

      this.setState((prevState) => ({
        versions: [...prevState.versions, enhancedText],
        currentIndex: prevState.versions.length,
      }));
    } catch (error) {
      logError("Enhance error", error);
      const errorMessage = error.message || "";

      if (errorMessage.includes("Quota") || error.response?.status === 429) {
        this.setState({
          quotaError: "Quota exceeded. Please try again later.",
        });
      } else {
        toast.error("Unable to enhance text. Please try again.");
      }
    } finally {
      this.setState({ isEnhancing: false });
    }
  };

  handleOptionChange = (key, value) => {
    this.setState((prevState) => {
      const newOptions = { ...prevState.options, [key]: value };
      localStorage.setItem("ai_settings", JSON.stringify(newOptions));
      return { options: newOptions };
    });
  };

  handleCopy = async () => {
    const { versions, currentIndex } = this.state;
    const textToCopy = versions[currentIndex];

    try {
      await navigator.clipboard.writeText(textToCopy);
      this.setState({ copied: true });
      toast.success("Copied!");
      setTimeout(() => {
        this.setState({ copied: false });
      }, 2000);
    } catch (error) {
      logError("Failed to copy", error);
      toast.error("Unable to copy");
    }
  };

  handlePreviousVersion = () => {
    this.setState((prevState) => ({
      currentIndex: Math.max(0, prevState.currentIndex - 1),
    }));
  };

  handleNextVersion = () => {
    this.setState((prevState) => ({
      currentIndex: Math.min(
        prevState.versions.length - 1,
        prevState.currentIndex + 1,
      ),
    }));
  };

  handleTranslate = async (language) => {
    const { versions, currentIndex, selection } = this.state;
    const currentText = versions[currentIndex];

    // Determine if we are translating selection or full text
    const isPartial =
      selection && selection.text && selection.text.trim().length > 0;
    const textToProcess = isPartial ? selection.text : currentText;

    if (!textToProcess || !textToProcess.trim()) {
      toast.error("Please enter text to translate");
      return;
    }

    this.setState({ isEnhancing: true });
    try {
      const result = await aiService.translateText(textToProcess, language);

      this.setState((prevState) => {
        let newText;
        if (isPartial) {
          // Replace selected part in current text
          const fullText = prevState.versions[prevState.currentIndex];
          newText =
            fullText.substring(0, selection.start) +
            result.translatedText +
            fullText.substring(selection.end);
        } else {
          newText = result.translatedText;
        }

        // Add as NEW version
        const newVersions = [...prevState.versions, newText];
        return {
          versions: newVersions,
          currentIndex: newVersions.length - 1,
          isEnhancing: false,
          selection: null,
          showFloatingMenu: false,
        };
      });
      toast.success(`Translated to ${language}`);
    } catch (error) {
      logError("Error", error);
      toast.error("Translation failed");
      this.setState({ isEnhancing: false });
    }
  };

  handleSelectionAction = async (action, param = null) => {
    const { selection, options } = this.state;
    if (!selection || !selection.text) return;

    if (action === "translate") {
      this.handleTranslate(param);
      return;
    }

    this.setState({ isEnhancing: true, showFloatingMenu: false });

    try {
      let requestOptions = { ...options };

      if (action === "rephrase") {
        requestOptions.tone = "neutral";
      } else if (action === "tone") {
        requestOptions.tone = param;
      } else if (action === "shorten") {
        requestOptions.length = "shorter";
      } else if (action === "expand") {
        requestOptions.length = "longer";
      } else if (action === "hashtag") {
        this.handleHashtagGeneration();
        return;
      }

      const { enhancedText } = await aiService.enhanceText({
        text: selection.text,
        platform: this.props.platform,
        options: requestOptions,
      });

      this.setState((prevState) => {
        const fullText = prevState.versions[prevState.currentIndex];
        const newText =
          fullText.substring(0, selection.start) +
          enhancedText +
          fullText.substring(selection.end);
        const newVersions = [...prevState.versions, newText];
        return {
          versions: newVersions,
          currentIndex: newVersions.length - 1,
          isEnhancing: false,
          selection: null,
        };
      });
      toast.success("Updated selection");
    } catch (error) {
      logError("Error", error);
      toast.error("Enhancement failed");
      this.setState({ isEnhancing: false });
    }
  };

  handleContentChange = (e) => {
    const newText = e.target.value;
    this.setState((prevState) => {
      const newVersions = [...prevState.versions];
      newVersions[prevState.currentIndex] = newText;
      return { versions: newVersions };
    });
  };

  handleTextSelect = (e) => {
    const textarea = e.target;
    const { selectionStart, selectionEnd, value } = textarea;

    if (selectionStart !== selectionEnd) {
      const selectedText = value.substring(selectionStart, selectionEnd);
      this.setState({
        selection: {
          start: selectionStart,
          end: selectionEnd,
          text: selectedText,
        },
        showFloatingMenu: true,
      });
    } else {
      // Only clear if actually clicked strictly without selection.
      // In Textarea, onChange also triggers, so onSelect is enough.
      this.setState({
        selection: null,
        showFloatingMenu: false,
      });
    }
  };

  handleAccept = () => {
    const { versions, currentIndex } = this.state;
    const selectedText = versions[currentIndex];

    if (this.props.onAccept) {
      const html = markdownToHtml(selectedText);
      this.props.onAccept(html);
    }
  };

  handleGenerateImage = async () => {
    const { imagePrompt } = this.state;
    if (!imagePrompt.trim()) return;

    this.setState({ isGeneratingImage: true });

    try {
      // Call Stability AI via backend - no seed means random
      const result = await aiService.generateImage({
        text: imagePrompt,
        style: "realistic",
        aspectRatio: "1:1",
        // seed is optional - if not provided, API generates random seed
      });

      this.setState((prevState) => ({
        generatedImages: [
          ...(result.images || []),
          ...prevState.generatedImages,
        ],
        lastImageSeed: result.seed,
        isGeneratingImage: false,
      }));
      toast.success(`Image generated! Seed: ${result.seed}`);
    } catch (error) {
      logError("Image generation error", error);
      toast.error(error.message || "Failed to generate image");
      this.setState({ isGeneratingImage: false });
    }
  };

  handleUseImage = (url) => {
    if (this.props.onAddMedia) {
      this.props.onAddMedia(url);
      toast.success("Image added to post!");
      // Keep modal open or close? Usually user might want to generate more.
      // Let's keep it open for now, user can cancel manually.
    }
  };

  handleHashtagGeneration = async () => {
    const { versions, currentIndex, selection } = this.state;
    const currentText = versions[currentIndex];

    // Use selection if available to generate context-aware hashtags,
    // OR use full text if no selection.
    const textToProcess =
      selection && selection.text ? selection.text : currentText;
    if (!textToProcess) return;

    this.setState({ isEnhancing: true, showFloatingMenu: false }); // Hide menu immediately

    try {
      const hashtags = await aiService.generateHashtags({
        text: textToProcess,
        platform: this.props.platform || "facebook",
        count: 5,
      });

      // Format: "\n\n#tag1 #tag2 ..."
      const hashtagString = "\n\n" + hashtags.join(" ");

      this.setState((prevState) => {
        // Determine where to insert/append.
        // Standard behavior: Append to bottom of the FULL text.
        const fullText = prevState.versions[prevState.currentIndex];
        const newText = fullText + hashtagString;

        const newVersions = [...prevState.versions, newText];
        return {
          versions: newVersions,
          currentIndex: newVersions.length - 1,
          isEnhancing: false,
          selection: null,
        };
      });

      toast.success("Hashtags generated!");
    } catch (error) {
      logError("Error", error);
      toast.error("Failed to generate hashtags");
      this.setState({ isEnhancing: false });
    }
  };

  handleImprovePrompt = async () => {
    const { imagePrompt, referenceImages } = this.state;
    if (!imagePrompt.trim() && referenceImages.length === 0) return;

    this.setState({ isImprovingPrompt: true });

    try {
      // Convert images to base64 strings (without data:image prefix for API if needed,
      // but usually client services handle that. Let's send full base64)
      const images = referenceImages.map((img) => img.preview);

      // Gọi API để cải thiện prompt - dịch sang tiếng Anh và tối ưu
      const result = await aiService.improveImagePrompt(imagePrompt, images);
      this.setState({
        imagePrompt: result.improvedPrompt,
        isImprovingPrompt: false,
      });
      toast.success("Prompt improved!");
    } catch (error) {
      logError("Improve prompt error", error);
      toast.error(error.message || "Failed to improve prompt");
      this.setState({ isImprovingPrompt: false });
    }
  };

  handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    // Limit total images to 3
    const currentCount = this.state.referenceImages.length;
    const availableSlots = 3 - currentCount;

    if (availableSlots <= 0) {
      toast.error("You can only add up to 3 reference images");
      return;
    }

    const filesToProcess = files.slice(0, availableSlots);

    const resizeImage = (file) => {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement("canvas");
            let width = img.width;
            let height = img.height;
            const MAX_SIZE = 1024;

            if (width > MAX_SIZE || height > MAX_SIZE) {
              if (width > height) {
                height *= MAX_SIZE / width;
                width = MAX_SIZE;
              } else {
                width *= MAX_SIZE / height;
                height = MAX_SIZE;
              }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, width, height);

            // Convert to JPEG with checking quality
            resolve(canvas.toDataURL("image/jpeg", 0.8));
          };
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
      });
    };

    filesToProcess.forEach(async (file) => {
      if (!file.type.startsWith("image/")) return;

      try {
        const resizedPreview = await resizeImage(file);
        this.setState((prevState) => ({
          referenceImages: [
            ...prevState.referenceImages,
            {
              file,
              preview: resizedPreview,
            },
          ],
        }));
      } catch (err) {
        logError("Error processing image", err);
        toast.error("Failed to process image");
      }
    });

    // Reset input
    e.target.value = "";
  };

  handleRemoveImage = (index) => {
    this.setState((prevState) => ({
      referenceImages: prevState.referenceImages.filter((_, i) => i !== index),
    }));
  };

  htmlToMarkdown = (html) => {
    if (!html) return "";
    let text = html;
    // Basic replacements for paragraphs and breaks
    text = text.replace(/<br\s*\/?>/gi, "\n");
    text = text.replace(/<\/p>/gi, "\n\n");
    text = text.replace(/<p.*?>/gi, "");

    // Inline styles
    text = text.replace(/<strong>(.*?)<\/strong>/gi, "**$1**");
    text = text.replace(/<b>(.*?)<\/b>/gi, "**$1**");
    text = text.replace(/<em>(.*?)<\/em>/gi, "*$1*");
    text = text.replace(/<i>(.*?)<\/i>/gi, "*$1*");

    // Lists
    text = text.replace(/<ul>/gi, "");
    text = text.replace(/<\/ul>/gi, "");
    text = text.replace(/<li>/gi, "- ");
    text = text.replace(/<\/li>/gi, "\n");

    // Clean up
    text = text.replace(/\n\s*\n\s*\n/g, "\n\n");

    // Decode basic entities
    text = text.replace(/&nbsp;/g, " ");
    text = text.replace(/&amp;/g, "&");
    text = text.replace(/&lt;/g, "<");
    text = text.replace(/&gt;/g, ">");

    return text.trim();
  };

  renderTextTab = () => {
    const { originalText } = this.props;
    const { versions, currentIndex, copied, isEnhancing, options, quotaError } =
      this.state;
    const currentEnhancedText = versions[currentIndex];
    const hasEnhancedText = versions.length > 0;

    return (
      <div className="flex flex-col h-full bg-slate-50/50">
        {/* 1. TOP TOOLBAR */}
        <div className="h-16 bg-white border-b border-slate-200 flex items-center px-4 md:px-6 gap-2 shrink-0 z-20">
          {/* Tone Selector */}
          <div className="relative group">
            <button className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-purple-700 hover:bg-slate-50 border border-transparent hover:border-slate-200 rounded-md transition-all">
              <span className="opacity-50 uppercase tracking-wider text-[10px]">
                Tone
              </span>
              <span className="capitalize text-slate-900">{options.tone}</span>
              <HiChevronDown className="text-slate-400 w-3 h-3 group-hover:text-slate-600" />
            </button>
            <div className="absolute top-full left-0 pt-2 w-48 hidden group-hover:block z-50 animate-in fade-in zoom-in-95">
              <div className="bg-white border border-slate-100 shadow-xl rounded-lg p-1.5">
                {AI_TONE_OPTIONS.map((group) => (
                  <div key={group.group} className="mb-1 last:mb-0">
                    <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {group.group}
                    </div>
                    {group.options.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() =>
                          this.handleOptionChange("tone", opt.value)
                        }
                        className={cn(
                          "w-full text-left px-2 py-1.5 text-xs rounded-md transition-colors",
                          options.tone === opt.value
                            ? "bg-slate-100 text-slate-900 font-bold"
                            : "text-slate-600 hover:bg-slate-50",
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Length Selector (Dropdown) */}
          <div className="relative group">
            <button className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-purple-700 hover:bg-slate-50 border border-transparent hover:border-slate-200 rounded-md transition-all">
              <span className="opacity-50 uppercase tracking-wider text-[10px]">
                Length
              </span>
              <span className="capitalize text-slate-900">
                {options.length}
              </span>
              <HiChevronDown className="text-slate-400 w-3 h-3 group-hover:text-slate-600" />
            </button>
            <div className="absolute top-full left-0 pt-2 w-32 hidden group-hover:block z-50 animate-in fade-in zoom-in-95">
              <div className="bg-white border border-slate-100 shadow-xl rounded-lg p-1.5">
                {AI_LENGTH_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => this.handleOptionChange("length", opt.value)}
                    className={cn(
                      "w-full text-left px-2 py-1.5 text-xs rounded-md transition-colors",
                      options.length === opt.value
                        ? "bg-slate-100 text-slate-900 font-bold"
                        : "text-slate-600 hover:bg-slate-50",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Translate Button */}
          <div className="relative group">
            <button className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-purple-700 hover:bg-slate-50 border border-transparent hover:border-slate-200 rounded-md transition-all">
              <HiGlobeAlt className="w-3.5 h-3.5" />
              <span>Translate</span>
              <HiChevronDown className="w-3 h-3 opacity-50" />
            </button>
            <div className="absolute top-full left-0 pt-2 w-40 hidden group-hover:block z-50">
              <div className="bg-white border border-slate-100 shadow-xl rounded-lg overflow-hidden">
                <div className="max-h-60 overflow-y-auto p-1.5">
                  {[
                    "English",
                    "Vietnamese",
                    "Spanish",
                    "French",
                    "German",
                    "Italian",
                    "Chinese",
                    "Japanese",
                    "Korean",
                  ].map((lang) => (
                    <button
                      key={lang}
                      onClick={() => this.handleTranslate(lang)}
                      className="w-full text-left px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900 rounded-md transition-colors font-medium"
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Settings Dropdown */}
          <div className="relative group">
            <button className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-purple-700 hover:bg-slate-50 border border-transparent hover:border-slate-200 rounded-md transition-all">
              <HiCog6Tooth className="w-3.5 h-3.5" />
              <span>Settings</span>
              <HiChevronDown className="w-3 h-3 opacity-50" />
            </button>
            <div className="absolute top-full left-0 pt-2 w-64 hidden group-hover:block z-50">
              <div className="bg-white border border-slate-100 shadow-xl rounded-lg p-3 flex flex-col gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">
                    Emoji Level
                  </label>
                  <div className="flex flex-col gap-1">
                    {AI_EMOJI_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() =>
                          this.handleOptionChange("emoji", opt.value)
                        }
                        className={cn(
                          "flex items-center justify-between px-2 py-1.5 rounded text-xs transition-colors text-left",
                          options.emoji === opt.value
                            ? "bg-slate-100 text-slate-900 font-bold"
                            : "text-slate-600 hover:bg-slate-50",
                        )}
                      >
                        <span>{opt.label}</span>
                        {options.emoji === opt.value && (
                          <HiCheckCircle className="w-3.5 h-3.5 text-slate-900" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="h-px bg-slate-100"></div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">
                    CTA Style
                  </label>
                  <div className="flex flex-col gap-1">
                    {AI_CTA_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() =>
                          this.handleOptionChange("cta", opt.value)
                        }
                        className={cn(
                          "flex items-center justify-between px-2 py-1.5 rounded text-xs transition-colors text-left",
                          options.cta === opt.value
                            ? "bg-slate-100 text-slate-900 font-bold"
                            : "text-slate-600 hover:bg-slate-50",
                        )}
                      >
                        <span>{opt.label}</span>
                        {options.cta === opt.value && (
                          <HiCheckCircle className="w-3.5 h-3.5 text-slate-900" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="h-px bg-slate-100"></div>
                <div className="space-y-2">
                  <label className="flex items-center justify-between cursor-pointer group/toggle">
                    <span className="text-xs text-slate-700 font-medium group-hover/toggle:text-slate-900">
                      Integrate Hashtags
                    </span>
                    <input
                      type="checkbox"
                      checked={options.hashtag || false}
                      onChange={(e) =>
                        this.handleOptionChange("hashtag", e.target.checked)
                      }
                      className="accent-black w-3.5 h-3.5 rounded border-slate-300 focus:ring-slate-500"
                    />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer group/toggle">
                    <span className="text-xs text-slate-700 font-medium group-hover/toggle:text-slate-900">
                      Suggest Image Prompt
                    </span>
                    <input
                      type="checkbox"
                      checked={options.suggestImage || false}
                      onChange={(e) =>
                        this.handleOptionChange(
                          "suggestImage",
                          e.target.checked,
                        )
                      }
                      className="accent-black w-3.5 h-3.5 rounded border-slate-300 focus:ring-slate-500"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1"></div>
          {/* Enhance / Regenerate CTA */}
          <button
            onClick={() => this.handleEnhance(hasEnhancedText)}
            disabled={isEnhancing}
            className={cn(
              "px-4 py-2 rounded-md text-xs font-bold shadow-md transition-all flex items-center gap-2 transform active:scale-95",
              hasEnhancedText
                ? "bg-white text-slate-700 border border-slate-200 hover:border-slate-400 hover:text-slate-900"
                : "bg-black text-white hover:bg-slate-800 hover:shadow-lg",
            )}
          >
            {isEnhancing ? (
              <HiArrowPath className="animate-spin w-3.5 h-3.5" />
            ) : (
              <HiSparkles
                className={cn(
                  "w-3.5 h-3.5",
                  hasEnhancedText ? "text-slate-900" : "text-white",
                )}
              />
            )}
            {isEnhancing
              ? "Working..."
              : hasEnhancedText
                ? "Regenerate"
                : "Magic Enhance"}
          </button>
        </div>
        {/* 2. MAIN WORKSPACE */}
        <div className="flex-1 flex overflow-hidden relative">
          {/* Original Text Reference (Left Panel) */}
          <div className="w-[30%] max-w-[320px] bg-slate-50/50 border-r border-slate-200 flex flex-col hidden lg:flex">
            <div className="px-5 py-3 border-b border-slate-100 flex justify-between items-center bg-white/50 backdrop-blur-sm">
              <span className="text-xs font-medium text-slate-400">
                Original
              </span>
              <span className="text-[10px] text-slate-400 font-mono bg-slate-100 px-1.5 py-0.5 rounded">
                {originalText.length} chars
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
              <div className="p-4 bg-white border border-slate-200 rounded-lg shadow-sm">
                <p className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed opacity-80">
                  {this.htmlToMarkdown(originalText)}
                </p>
              </div>
            </div>
          </div>
          {/* Editor Canvas (Center) */}
          <div className="flex-1 bg-slate-100/50 relative flex flex-col p-4 md:p-6 lg:p-8 overflow-hidden">
            {/* Error Banner */}
            {quotaError && (
              <div className="mb-4 mx-auto max-w-2xl w-full p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-3 text-amber-700 text-xs font-medium animate-in fade-in slide-in-from-top-2 shadow-sm">
                <div className="p-1 bg-amber-100 rounded-full">
                  <HiExclamationTriangle className="w-3.5 h-3.5" />
                </div>
                <p>{quotaError}</p>
              </div>
            )}
            {/* Editor Card */}
            <div className="flex-1 mx-auto w-full max-w-3xl bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden flex flex-col relative group transition-all duration-500">
              {/* Editor Header */}
              {hasEnhancedText && (
                <div className="h-10 border-b border-slate-50 flex items-center justify-between px-4 bg-slate-50/30">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={this.handlePreviousVersion}
                      disabled={currentIndex === 0}
                      className="p-1 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded transition-colors disabled:opacity-30"
                    >
                      <HiChevronLeft size={14} />
                    </button>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2">
                      Version {currentIndex + 1}/{versions.length}
                    </span>
                    <button
                      onClick={this.handleNextVersion}
                      disabled={currentIndex === versions.length - 1}
                      className="p-1 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded transition-colors disabled:opacity-30"
                    >
                      <HiChevronRight size={14} />
                    </button>
                  </div>
                  <button
                    onClick={this.handleCopy}
                    className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 hover:text-blue-600 bg-transparent hover:bg-blue-50 px-2 py-1 rounded transition-colors"
                  >
                    {copied ? (
                      <HiCheckCircle className="text-green-500 w-3.5 h-3.5" />
                    ) : (
                      <HiDocumentDuplicate className="w-3.5 h-3.5" />
                    )}{" "}
                    {copied ? "COPIED" : "COPY"}
                  </button>
                </div>
              )}
              {/* Content Area */}
              <div className="flex-1 relative overflow-hidden bg-white">
                {isEnhancing ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-white z-10 animate-in fade-in duration-500">
                    <div className="relative mb-6">
                      <div className="absolute inset-0 bg-slate-200 rounded-full animate-ping opacity-20"></div>
                      <div className="relative p-4 bg-slate-50 rounded-full border border-slate-100">
                        <HiSparkles className="w-8 h-8 text-slate-900 animate-pulse" />
                      </div>
                    </div>
                    <h3 className="text-sm font-bold text-slate-800 tracking-tight">
                      Writing Magic...
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Refining tone: {options.tone}
                    </p>
                  </div>
                ) : hasEnhancedText ? (
                  <>
                    {/* Floating Toolbar */}
                    {this.state.showFloatingMenu && (
                      <div className="absolute top-4 right-4 z-30 w-56 bg-white rounded-lg shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 overflow-visible">
                        {/* Rephrase */}
                        <button
                          onClick={() => this.handleSelectionAction("rephrase")}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors first:rounded-t-xl"
                        >
                          <HiPencil className="w-4 h-4 text-slate-600" />
                          <span className="text-sm font-medium">Rephrase</span>
                        </button>

                        {/* Change Tone (Submenu) */}
                        <div className="relative group/tone w-full">
                          <button className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors justify-between">
                            <div className="flex items-center gap-3">
                              <HiAdjustmentsHorizontal className="w-4 h-4 text-slate-400" />
                              <span className="text-sm font-medium">
                                Change Tone
                              </span>
                            </div>
                            <HiChevronRight className="w-3.5 h-3.5 text-slate-400" />
                          </button>
                          {/* Bridge for hover */}
                          <div className="absolute right-full top-0 pr-2 w-40 hidden group-hover/tone:block z-50">
                            <div className="bg-white border border-slate-100 shadow-xl rounded-lg overflow-hidden py-1">
                              {AI_TONE_OPTIONS.flatMap((g) => g.options).map(
                                (opt) => (
                                  <button
                                    key={opt.value}
                                    onClick={() =>
                                      this.handleSelectionAction(
                                        "tone",
                                        opt.value,
                                      )
                                    }
                                    className="w-full text-left px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium"
                                  >
                                    {opt.label}
                                  </button>
                                ),
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Shorten */}
                        <button
                          onClick={() => this.handleSelectionAction("shorten")}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                          <HiBars2 className="w-4 h-4 text-slate-400" />
                          <span className="text-sm font-medium">Shorten</span>
                        </button>

                        {/* Expand */}
                        <button
                          onClick={() => this.handleSelectionAction("expand")}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                          <HiBars3BottomLeft className="w-4 h-4 text-slate-400" />
                          <span className="text-sm font-medium">Expand</span>
                        </button>

                        <div className="my-1 border-t border-slate-100"></div>

                        {/* Translate (Submenu) */}
                        <div className="relative group/translate w-full">
                          <button className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors justify-between">
                            <div className="flex items-center gap-3">
                              <HiGlobeAlt className="w-4 h-4 text-slate-400" />
                              <span className="text-sm font-medium">
                                Translate
                              </span>
                            </div>
                            <HiChevronRight className="w-3.5 h-3.5 text-slate-400" />
                          </button>
                          {/* Bridge for hover */}
                          <div className="absolute right-full top-0 pr-2 w-40 hidden group-hover/translate:block z-50">
                            <div className="bg-white border border-slate-100 shadow-xl rounded-lg overflow-hidden max-h-60 overflow-y-auto py-1">
                              {[
                                "English",
                                "Vietnamese",
                                "Spanish",
                                "Chinese",
                                "Japanese",
                              ].map((lang) => (
                                <button
                                  key={lang}
                                  onClick={() =>
                                    this.handleSelectionAction(
                                      "translate",
                                      lang,
                                    )
                                  }
                                  className="w-full text-left px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium"
                                >
                                  {lang}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Generate Hashtag */}
                        <button
                          onClick={() => this.handleSelectionAction("hashtag")}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors last:rounded-b-xl"
                        >
                          <HiHashtag className="w-4 h-4 text-slate-400" />
                          <span className="text-sm font-medium">
                            Generate Hashtag
                          </span>
                        </button>
                      </div>
                    )}
                    <textarea
                      value={currentEnhancedText}
                      onChange={this.handleContentChange}
                      onSelect={this.handleTextSelect}
                      className="w-full h-full p-6 md:p-8 text-slate-800 leading-relaxed text-[15px] outline-none resize-none font-sans scroll-smooth custom-scrollbar"
                      placeholder="Result will appear here..."
                      spellCheck="false"
                    />
                  </>
                ) : (
                  <div
                    onClick={() => this.handleEnhance(false)}
                    className="absolute inset-0 flex flex-col items-center justify-center p-8 bg-slate-50/50 hover:bg-slate-100/50 transition-colors cursor-pointer group"
                  >
                    <div className="w-16 h-16 bg-white rounded-2xl shadow-lg shadow-slate-200 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:shadow-slate-200 transition-all duration-500 border border-slate-100">
                      <HiSparkles className="w-8 h-8 text-slate-800 group-hover:rotate-12 transition-transform" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-800 mb-2">
                      Ready to create?
                    </h3>
                    <p className="text-sm text-slate-500 text-center max-w-sm leading-relaxed">
                      Configure text options above, or simple click{" "}
                      <strong className="text-slate-900">Magic Enhance</strong>{" "}
                      to start instantly.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  renderImageTab = () => {
    const {
      isGeneratingImage,
      imagePrompt,
      generatedImages,
      referenceImages,
      isImprovingPrompt,
      lastImageSeed,
    } = this.state;
    return (
      <div className="flex-1 flex overflow-hidden bg-slate-50">
        {/* LEFT: Prompt Input */}
        <div className="w-full md:w-[360px] bg-white border-r border-slate-200 flex flex-col z-10 shadow-[4px_0_24px_-12px_rgba(0,0,0,0.1)]">
          <div className="p-5 flex-1 overflow-y-auto space-y-6">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-black"></span>{" "}
                  Image Prompt
                </label>
                <button
                  onClick={this.handleImprovePrompt}
                  disabled={isImprovingPrompt || !imagePrompt.trim()}
                  className="text-[10px] font-bold text-slate-700 hover:text-black flex items-center gap-1 disabled:opacity-50 transition-colors bg-slate-100 px-2 py-1 rounded-md"
                >
                  {isImprovingPrompt ? (
                    <HiArrowPath className="animate-spin" />
                  ) : (
                    <HiSparkles />
                  )}{" "}
                  Improve
                </button>
              </div>
              <textarea
                value={imagePrompt}
                onChange={(e) => this.setState({ imagePrompt: e.target.value })}
                placeholder="Describe your image..."
                className="w-full h-32 p-3 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-slate-200 focus:border-slate-400 outline-none transition-all resize-none text-sm text-slate-700"
              />
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  References ({referenceImages.length}/3)
                </label>
                <label className="cursor-pointer text-xs text-slate-700 font-bold hover:text-black flex items-center gap-1 bg-slate-100 px-2 py-1 rounded-md">
                  <HiPlus size={10} /> Add{" "}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    multiple
                    onChange={this.handleImageUpload}
                  />
                </label>
              </div>
              {referenceImages.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {referenceImages.map((img, idx) => (
                    <div
                      key={idx}
                      className="relative aspect-square group rounded-md overflow-hidden border border-slate-200"
                    >
                      <img
                        src={img.preview}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                      <button
                        onClick={() => this.handleRemoveImage(idx)}
                        className="absolute top-1 right-1 bg-black/50 hover:bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <HiXMark size={10} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="pt-2 mt-auto">
              <button
                onClick={this.handleGenerateImage}
                disabled={isGeneratingImage || !imagePrompt.trim()}
                className="w-full py-2.5 bg-black hover:bg-slate-800 text-white rounded-lg font-bold shadow-lg transition-all transform active:scale-95 flex items-center justify-center gap-2"
              >
                {isGeneratingImage ? (
                  <HiArrowPath className="animate-spin" />
                ) : (
                  <HiSparkles />
                )}{" "}
                Generate Art
              </button>
              {lastImageSeed && (
                <p className="text-[10px] text-slate-400 text-center mt-2 font-mono">
                  Seed: {lastImageSeed}
                </p>
              )}
            </div>
          </div>
        </div>
        {/* RIGHT: Gallery */}
        <div className="flex-1 bg-slate-100/50 p-6 overflow-y-auto">
          {generatedImages.length > 0 ? (
            <div className="grid grid-cols-2 gap-4">
              {this.state.generatedImages.map((img, idx) => (
                <div
                  key={idx}
                  className="group relative aspect-square bg-slate-200 rounded-lg overflow-hidden border border-slate-200 shadow-sm hover:shadow-xl transition-all"
                >
                  <img
                    src={img}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      onClick={() => this.handleUseImage(img)}
                      className="bg-white text-slate-900 px-4 py-2 rounded-md font-bold text-xs shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
                    >
                      <HiPlus size={14} /> Use
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 opacity-60">
              <div className="p-4 bg-slate-200 rounded-full mb-2">
                <HiSparkles size={24} />
              </div>
              <p className="text-sm font-medium">Your masterpiece awaits</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  render() {
    const { isOpen, onClose, platform } = this.props;
    const { activeTab } = this.state;

    if (!isOpen) return null;

    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-300 ring-1 ring-slate-900/5">
          {/* GLOBAL HEADER */}
          <div className="h-16 px-6 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white z-20">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center shadow-lg shadow-slate-200 text-white">
                <HiSparkles className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 leading-tight">
                  AI Studio
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  Optimized for{" "}
                  <span className="capitalize text-slate-700">{platform}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Tab Switcher - Moved to Right */}
              <div className="bg-slate-100/80 p-1 rounded-lg flex gap-1">
                <button
                  onClick={() => this.setState({ activeTab: "text" })}
                  className={cn(
                    "px-6 py-2 text-xs font-bold rounded-md transition-all flex items-center gap-2",
                    activeTab === "text"
                      ? "bg-white text-slate-800 shadow-sm ring-1 ring-black/5"
                      : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50",
                  )}
                >
                  <HiDocumentDuplicate size={14} />
                  Text Lab
                </button>
                <button
                  onClick={() => this.setState({ activeTab: "image" })}
                  className={cn(
                    "px-6 py-2 text-xs font-bold rounded-md transition-all flex items-center gap-2",
                    activeTab === "image"
                      ? "bg-white text-slate-800 shadow-sm ring-1 ring-black/5"
                      : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50",
                  )}
                >
                  <HiSparkles size={14} />
                  Image Creator
                </button>
              </div>

              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-all"
              >
                <HiXMark size={24} />
              </button>
            </div>
          </div>

          {/* CONTENT AREA */}
          <div className="flex-1 overflow-hidden relative bg-slate-50">
            {activeTab === "text"
              ? this.renderTextTab()
              : this.renderImageTab()}
          </div>

          {/* GLOBAL FOOTER */}
          <div className="h-10 border-t border-slate-100 bg-white flex items-center justify-between px-6 shrink-0 z-20">
            <div className="flex items-center gap-3 text-[10px] font-medium text-slate-400">
              <div className="flex items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
                Gemini 2.5 Flash
              </div>
              <span className="text-slate-200">|</span>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                Stability AI
              </div>
            </div>
            {activeTab === "text" && (
              <div className="flex gap-2">
                <button
                  onClick={this.handleAccept}
                  className="text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
                >
                  Apply Changes (Enter)
                </button>
              </div>
            )}
            {activeTab === "image" && (
              <div className="text-[10px] text-slate-400 italic">
                Generated images are auto-saved to library
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default AIEnhanceModal;
