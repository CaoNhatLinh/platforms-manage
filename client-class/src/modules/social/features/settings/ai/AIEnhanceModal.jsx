import React, { Component } from "react";

import { toast } from "react-hot-toast";
import {
  HiArrowPath,
  HiCheckCircle,
  HiChevronLeft,
  HiChevronRight,
  HiDocumentDuplicate,
  HiExclamationTriangle,
  HiSparkles,
  HiXMark,
} from "react-icons/hi2";

import { AI_DEFAULT_OPTIONS } from "../../../constants/ai.config";
import { aiService } from "../../../services/aiService";
import { logError } from "../../../utils/logger";
import { markdownToHtml } from "../../../utils/markdownToHtml";
import { cn } from "../../../utils/uiUtils";

import AIFloatingMenu from "./AIFloatingMenu";
import AIImageCreator from "./AIImageCreator";
import AIOptionsToolbar from "./AIOptionsToolbar";

const MAX_REFERENCE_IMAGES = 3;
const MAX_IMAGE_DIMENSION = 1024;
const DEFAULT_HASHTAG_COUNT = 5;
const RESIZE_IMAGE_QUALITY = 0.8;
const COPY_FEEDBACK_DELAY_MS = 2000;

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
      activeTab: "text",
      isGeneratingImage: false,
      isImprovingPrompt: false,
      generatedImages: [],
      referenceImages: [],
      imagePrompt: "",
      lastImageSeed: null,
      selection: null,
      showFloatingMenu: false,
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
      }, COPY_FEEDBACK_DELAY_MS);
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
          const fullText = prevState.versions[prevState.currentIndex];
          newText =
            fullText.substring(0, selection.start) +
            result.translatedText +
            fullText.substring(selection.end);
        } else {
          newText = result.translatedText;
        }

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
      const result = await aiService.generateImage({
        text: imagePrompt,
        style: "realistic",
        aspectRatio: "1:1",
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
    }
  };

  handleHashtagGeneration = async () => {
    const { versions, currentIndex, selection } = this.state;
    const currentText = versions[currentIndex];

    const textToProcess =
      selection && selection.text ? selection.text : currentText;
    if (!textToProcess) return;

    this.setState({ isEnhancing: true, showFloatingMenu: false });

    try {
      const hashtags = await aiService.generateHashtags({
        text: textToProcess,
        platform: this.props.platform || "facebook",
        count: DEFAULT_HASHTAG_COUNT,
      });

      const hashtagString = "\n\n" + hashtags.join(" ");

      this.setState((prevState) => {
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
      const images = referenceImages.map((img) => img.preview);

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

    const currentCount = this.state.referenceImages.length;
    const availableSlots = MAX_REFERENCE_IMAGES - currentCount;

    if (availableSlots <= 0) {
      toast.error(`You can only add up to ${MAX_REFERENCE_IMAGES} reference images`);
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
            const MAX_SIZE = MAX_IMAGE_DIMENSION;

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

            resolve(canvas.toDataURL("image/jpeg", RESIZE_IMAGE_QUALITY));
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
    text = text.replace(/<br\s*\/?>/gi, "\n");
    text = text.replace(/<\/p>/gi, "\n\n");
    text = text.replace(/<p.*?>/gi, "");

    text = text.replace(/<strong>(.*?)<\/strong>/gi, "**$1**");
    text = text.replace(/<b>(.*?)<\/b>/gi, "**$1**");
    text = text.replace(/<em>(.*?)<\/em>/gi, "*$1*");
    text = text.replace(/<i>(.*?)<\/i>/gi, "*$1*");

    text = text.replace(/<ul>/gi, "");
    text = text.replace(/<\/ul>/gi, "");
    text = text.replace(/<li>/gi, "- ");
    text = text.replace(/<\/li>/gi, "\n");

    text = text.replace(/\n\s*\n\s*\n/g, "\n\n");

    text = text.replace(/&nbsp;/g, " ");
    text = text.replace(/&amp;/g, "&");
    text = text.replace(/&lt;/g, "<");
    text = text.replace(/&gt;/g, ">");

    return text.trim();
  };

  handleLengthOptionClick = (e) => {
    const value = e.currentTarget.dataset.value;
    this.handleOptionChange("length", value);
  };

  handleTranslateClick = (e) => {
    const lang = e.currentTarget.dataset.lang;
    this.handleTranslate(lang);
  };

  handleEnhanceClick = () => {
    const hasEnhancedText = this.state.versions.length > 0;
    this.handleEnhance(hasEnhancedText);
  };

  handleRephrase = () => {
    this.handleSelectionAction("rephrase");
  };

  handleShorten = () => {
    this.handleSelectionAction("shorten");
  };

  handleExpand = () => {
    this.handleSelectionAction("expand");
  };

  handleHashtag = () => {
    this.handleSelectionAction("hashtag");
  };

  handleInitialEnhance = () => {
    this.handleEnhance(false);
  };

  handleImagePromptChange = (e) => {
    this.setState({ imagePrompt: e.target.value });
  };

  handleRemoveImageClick = (e) => {
    const index = parseInt(e.currentTarget.dataset.index, 10);
    this.handleRemoveImage(index);
  };

  handleUseImageClick = (e) => {
    const index = parseInt(e.currentTarget.dataset.index, 10);
    const img = this.state.generatedImages[index];
    if (img) this.handleUseImage(img);
  };

  handleTextTabClick = () => {
    this.setState({ activeTab: "text" });
  };

  handleImageTabClick = () => {
    this.setState({ activeTab: "image" });
  };

  renderTextTab = () => {
    const { originalText } = this.props;
    const { versions, currentIndex, copied, isEnhancing, options, quotaError } =
      this.state;
    const currentEnhancedText = versions[currentIndex];
    const hasEnhancedText = versions.length > 0;

    return (
      <div className="flex flex-col h-full bg-slate-50/50">
        <AIOptionsToolbar
          options={options}
          isEnhancing={isEnhancing}
          hasEnhancedText={hasEnhancedText}
          onOptionChange={this.handleOptionChange}
          onLengthOptionClick={this.handleLengthOptionClick}
          onTranslateClick={this.handleTranslateClick}
          onEnhanceClick={this.handleEnhanceClick}
        />
        <div className="flex-1 flex overflow-hidden relative">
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
          <div className="flex-1 bg-slate-100/50 relative flex flex-col p-4 md:p-6 lg:p-8 overflow-hidden">
            {quotaError && (
              <div className="mb-4 mx-auto max-w-2xl w-full p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-3 text-amber-700 text-xs font-medium animate-in fade-in slide-in-from-top-2 shadow-sm">
                <div className="p-1 bg-amber-100 rounded-full">
                  <HiExclamationTriangle className="w-3.5 h-3.5" />
                </div>
                <p>{quotaError}</p>
              </div>
            )}
            <div className="flex-1 mx-auto w-full max-w-3xl bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden flex flex-col relative group transition-all duration-500">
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
                    <AIFloatingMenu
                      isVisible={this.state.showFloatingMenu}
                      onRephrase={this.handleRephrase}
                      onShorten={this.handleShorten}
                      onExpand={this.handleExpand}
                      onHashtag={this.handleHashtag}
                      onSelectionAction={this.handleSelectionAction}
                    />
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
                    onClick={this.handleInitialEnhance}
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
      <AIImageCreator
        isGeneratingImage={isGeneratingImage}
        imagePrompt={imagePrompt}
        generatedImages={generatedImages}
        referenceImages={referenceImages}
        isImprovingPrompt={isImprovingPrompt}
        lastImageSeed={lastImageSeed}
        onImprovePrompt={this.handleImprovePrompt}
        onImagePromptChange={this.handleImagePromptChange}
        onImageUpload={this.handleImageUpload}
        onRemoveImageClick={this.handleRemoveImageClick}
        onGenerateImage={this.handleGenerateImage}
        onUseImageClick={this.handleUseImageClick}
      />
    );
  };

  render() {
    const { isOpen, onClose, platform } = this.props;
    const { activeTab } = this.state;

    if (!isOpen) return null;

    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-300 ring-1 ring-slate-900/5">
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
              <div className="bg-slate-100/80 p-1 rounded-lg flex gap-1">
                <button
                  onClick={this.handleTextTabClick}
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
                  onClick={this.handleImageTabClick}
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

          <div className="flex-1 overflow-hidden relative bg-slate-50">
            {activeTab === "text"
              ? this.renderTextTab()
              : this.renderImageTab()}
          </div>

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
