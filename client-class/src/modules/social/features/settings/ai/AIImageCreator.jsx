import React, { Component } from "react";

import {
  HiArrowPath,
  HiPlus,
  HiSparkles,
  HiXMark,
} from "react-icons/hi2";

class AIImageCreator extends Component {
  render() {
    const {
      isGeneratingImage,
      imagePrompt,
      generatedImages,
      referenceImages,
      isImprovingPrompt,
      lastImageSeed,
      onImprovePrompt,
      onImagePromptChange,
      onImageUpload,
      onRemoveImageClick,
      onGenerateImage,
      onUseImageClick,
    } = this.props;

    return (
      <div className="flex-1 flex overflow-hidden bg-slate-50">
        <div className="w-full md:w-[360px] bg-white border-r border-slate-200 flex flex-col z-10 shadow-[4px_0_24px_-12px_rgba(0,0,0,0.1)]">
          <div className="p-5 flex-1 overflow-y-auto space-y-6">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-black"></span>{" "}
                  Image Prompt
                </label>
                <button
                  onClick={onImprovePrompt}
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
                onChange={onImagePromptChange}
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
                    onChange={onImageUpload}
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
                        data-index={idx}
                        onClick={onRemoveImageClick}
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
                onClick={onGenerateImage}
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
        <div className="flex-1 bg-slate-100/50 p-6 overflow-y-auto">
          {generatedImages.length > 0 ? (
            <div className="grid grid-cols-2 gap-4">
              {generatedImages.map((img, idx) => (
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
                      data-index={idx}
                      onClick={onUseImageClick}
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
  }
}

export default AIImageCreator;
