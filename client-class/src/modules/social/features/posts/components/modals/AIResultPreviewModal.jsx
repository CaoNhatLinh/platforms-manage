import React from "react";
import {
  HiSparkles,
  HiArrowPath,
  HiCheck,
  HiXMark,
  HiBookmarkSquare,
} from "react-icons/hi2";
import { cn } from "@/shared/utils/uiUtils";

const AIResultPreviewModal = ({
  isOpen,
  isLoading,
  originalText,
  resultText,
  error, // NEW: Error message to display
  onInsert,
  onClose,
  onRegenerate,
  onSaveGroup, // NEW: Callback để lưu hashtag thành group
  actionType, // NEW: 'hashtag' | 'rephrase' | 'translate' | etc.
  title = "AI Result",
}) => {
  if (!isOpen) return null;

  // Detect if result is an error message
  const isError =
    error || (resultText && resultText.includes("Error generating text"));

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2 text-indigo-600">
            <HiSparkles className="w-5 h-5" />
            <h3 className="font-bold text-sm">{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-100 rounded-md text-slate-400 hover:text-slate-600 transition-colors"
          >
            <HiXMark className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto flex-1 custom-scrollbar">
          {isLoading ? (
            <div className="py-8 flex flex-col items-center justify-center text-slate-400 gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
              <p className="text-sm font-medium">Magic is happening...</p>
            </div>
          ) : isError ? (
            <div className="py-8 flex flex-col items-center justify-center gap-4">
              <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center">
                <HiXMark className="w-8 h-8 text-red-400" />
              </div>
              <div className="text-center">
                <h4 className="text-red-600 font-bold mb-1">
                  AI Service Unavailable
                </h4>
                <p className="text-slate-500 text-sm max-w-xs">
                  {error ||
                    "The AI model is currently overloaded. Please try again in a moment."}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Result */}
              <div className="bg-indigo-50/50 rounded-md p-3 border border-indigo-100">
                <label className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider mb-1 block">
                  Generated Result
                </label>
                <div className="text-slate-800 text-sm whitespace-pre-wrap leading-relaxed">
                  {resultText}
                </div>
              </div>

              {/* Original (Collapsed or Small) */}
              {originalText && (
                <div className="px-3 py-2 rounded-md bg-slate-50 border border-slate-100">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">
                    Original Selection
                  </label>
                  <div className="text-slate-500 text-xs line-clamp-3">
                    {originalText}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3">
          <button
            onClick={onRegenerate}
            disabled={isLoading}
            className="px-3 py-2 rounded-md text-sm font-medium text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <HiArrowPath
              className={cn("w-4 h-4", isLoading && "animate-spin")}
            />
            Try Again
          </button>

          <div className="flex items-center gap-2">
            {actionType === "hashtag" && onSaveGroup && !isError && (
              <button
                onClick={onSaveGroup}
                disabled={isLoading || !resultText}
                className="px-3 py-2 rounded-md text-sm font-medium text-emerald-600 hover:bg-emerald-50 border border-emerald-200 transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                <HiBookmarkSquare className="w-4 h-4" />
                Save Group
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-md text-sm font-medium text-slate-500 hover:bg-slate-100 transition-colors"
            >
              {isError ? "Close" : "Discard"}
            </button>
            {!isError && (
              <button
                onClick={onInsert}
                disabled={isLoading || !resultText}
                className="px-4 py-2 rounded-md text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm shadow-indigo-200 transition-all flex items-center gap-2 disabled:opacity-50"
              >
                <HiCheck className="w-4 h-4" />
                Insert
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIResultPreviewModal;
