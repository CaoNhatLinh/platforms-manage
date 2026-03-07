import { Component } from "react";

import {
  HiOutlineCodeBracket,
  HiOutlineExclamationTriangle,
  HiOutlineEye,
  HiOutlineSparkles,
} from "react-icons/hi2";

import { placeholderService } from "../../../services/placeholderService";
import { cn } from "../../../utils/uiUtils";

class PlaceholderPreview extends Component {
  constructor(props) {
    super(props);
    this.state = {
      mode: "preview",
      isLoading: true,
    };
  }

  async componentDidMount() {
    await placeholderService.loadPresets();
    this.setState({ isLoading: false });
  }

  handleSetPreviewMode = () => {
    this.setState({ mode: "preview" });
  };

  handleSetRawMode = () => {
    this.setState({ mode: "raw" });
  };

  render() {
    const { content, dataMap, className } = this.props;
    const { mode, isLoading } = this.state;

    if (isLoading) {
      return (
        <div className={cn("border border-slate-200 p-4", className)}>
          <div className="flex items-center gap-2 text-slate-400">
            <div className="w-4 h-4 border-2 border-slate-300 border-t-black rounded-full animate-spin" />
            <span className="text-xs">Loading preview...</span>
          </div>
        </div>
      );
    }

    const validation = placeholderService.validateContent(content);
    const detectedPlaceholders =
      placeholderService.getUniquePlaceholders(content);

    const previewContent =
      mode === "preview"
        ? placeholderService.replacePlaceholders(content, dataMap)
        : content;

    return (
      <div className={cn("border border-slate-200", className)}>
        <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <HiOutlineSparkles className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-medium text-slate-400">Preview</span>
            {detectedPlaceholders.length > 0 && (
              <span className="px-1.5 py-0.5 bg-black text-white text-xs font-semibold">
                {detectedPlaceholders.length} VAR
              </span>
            )}
          </div>

          <div className="flex gap-1">
            <button
              onClick={this.handleSetPreviewMode}
              className={cn(
                "px-2.5 py-1 text-xs font-medium transition-all flex items-center gap-1.5 border",
                mode === "preview"
                  ? "bg-black text-white border-black"
                  : "bg-white text-slate-400 hover:text-black border-slate-200 hover:border-black",
              )}
            >
              <HiOutlineEye className="w-3 h-3" />
              PREVIEW
            </button>
            <button
              onClick={this.handleSetRawMode}
              className={cn(
                "px-2.5 py-1 text-xs font-medium transition-all flex items-center gap-1.5 border",
                mode === "raw"
                  ? "bg-black text-white border-black"
                  : "bg-white text-slate-400 hover:text-black border-slate-200 hover:border-black",
              )}
            >
              <HiOutlineCodeBracket className="w-3 h-3" />
              RAW
            </button>
          </div>
        </div>

        {!validation.isValid && (
          <div className="px-3 py-2 bg-yellow-50 border-b border-yellow-200">
            {validation.errors.map((error, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 text-xs text-yellow-800"
              >
                <HiOutlineExclamationTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            ))}
          </div>
        )}

        <div className="p-4 min-h-[120px] bg-white">
          {mode === "preview" ? (
            <div className="prose prose-sm max-w-none">
              <p className="whitespace-pre-wrap text-sm text-slate-700 leading-relaxed">
                {previewContent || (
                  <span className="text-slate-300 italic">No content...</span>
                )}
              </p>
            </div>
          ) : (
            <pre className="text-xs font-mono text-slate-600 whitespace-pre-wrap overflow-x-auto">
              {content || (
                <span className="text-slate-300 italic">No content...</span>
              )}
            </pre>
          )}
        </div>

        {detectedPlaceholders.length > 0 && (
          <div className="px-3 py-2.5 bg-slate-50 border-t border-slate-200">
            <div className="mb-1.5">
              <span className="text-xs font-medium text-slate-400">
                Detected Variables
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {detectedPlaceholders.map((key, idx) => {
                const info = placeholderService.getPlaceholderInfo(key);
                const isValid = placeholderService.validatePlaceholder(key);

                return (
                  <div
                    key={idx}
                    className={cn(
                      "px-2 py-1 text-xs font-mono border transition-colors group relative",
                      isValid
                        ? "bg-white border-slate-200 text-slate-600 hover:border-black"
                        : "bg-red-50 border-red-200 text-red-600",
                    )}
                    title={info?.label || "Unknown variable"}
                  >
                    {`{${key}}`}
                    {info && (
                      <div className="absolute hidden group-hover:block bottom-full left-0 mb-1 px-2 py-1 bg-black text-white text-xs whitespace-nowrap z-10">
                        {info.label}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }
}

export default PlaceholderPreview;
