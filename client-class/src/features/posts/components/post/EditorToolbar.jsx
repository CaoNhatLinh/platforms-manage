import React, { useRef, useState } from 'react';
import { Image, ChevronUp, Upload, Link as LinkIcon, Sparkles, MapPin, MessageCircle, Phone, MoreHorizontal } from 'lucide-react';
const EditorToolbar = ({
    onFileSelect,
    onShowUrlInput,
    onEnhanceWithAI,
    postText,
    charCount,
    isUploading,
    isStory,
    hasSelection
}) => {
    const fileInputRef = useRef(null);
    const mediaMenuRef = useRef(null);
    const [showMediaMenu, setShowMediaMenu] = useState(false);
    const handleFileChange = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            onFileSelect(Array.from(e.target.files));
        }
        setShowMediaMenu(false);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };
    const hasText = postText && postText.trim().length > 0;
    return (
        <div className="p-3 border-t border-slate-200 flex items-center justify-between bg-white">
            <div className="flex items-center gap-4">
                <div className="relative flex items-center bg-slate-100 rounded-lg p-0.5" ref={mediaMenuRef}>
                    <button
                        onClick={() => fileInputRef.current.click()}
                        className="p-1.5 px-2 text-slate-600 hover:bg-white hover:text-blue-600 rounded-md transition-all flex items-center gap-2"
                        title="Upload File"
                        disabled={isUploading}
                    >
                        <Image size={18} />
                    </button>
                    <div className="w-px h-4 bg-slate-300 mx-0.5"></div>
                    <button
                        onClick={() => setShowMediaMenu(!showMediaMenu)}
                        className="p-1.5 text-slate-600 hover:bg-white hover:text-blue-600 rounded-md transition-all"
                        title="More Options"
                    >
                        <ChevronUp size={14} />
                    </button>
                    {showMediaMenu && (
                        <div className="absolute bottom-10 left-0 w-48 bg-white shadow-xl rounded-lg border border-slate-100 overflow-hidden z-50">
                            <button
                                onClick={() => {
                                    fileInputRef.current.click();
                                    setShowMediaMenu(false);
                                }}
                                className="w-full text-left px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                            >
                                <Upload size={16} /> Import File
                            </button>
                            <button
                                onClick={() => {
                                    onShowUrlInput();
                                    setShowMediaMenu(false);
                                }}
                                className="w-full text-left px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                            >
                                <LinkIcon size={16} /> Add from URL
                            </button>
                        </div>
                    )}
                </div>
                {!isStory && (
                    <div className="flex items-center gap-3 text-slate-400">
                        <button className="hover:text-blue-500 transition-colors" title="Check in"><MapPin size={20} /></button>
                        <button className="hover:text-blue-500 transition-colors" title="Get Messages"><MessageCircle size={20} /></button>
                        <button className="hover:text-blue-500 transition-colors" title="Get Calls"><Phone size={20} /></button>
                        <button className="hover:text-blue-500 transition-colors" title="More"><MoreHorizontal size={20} /></button>
                    </div>
                )}
            </div>
            {!isStory && (
                <div className="flex items-center gap-3">
                    <button
                        onClick={onEnhanceWithAI}
                        disabled={!hasText || isUploading}
                        className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed ${hasSelection
                            ? 'text-white bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600'
                            : 'text-white bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700'
                            }`}
                        title={hasSelection ? "Enhance selected text with AI" : "Enhance all text with AI"}
                    >
                        <Sparkles size={16} />
                        <span>{hasSelection ? 'Enhance Selection' : 'Enhance with AI'}</span>
                    </button>
                    <div className="text-xs text-slate-400 font-medium">
                        {charCount} chars
                    </div>
                </div>
            )}
            <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                multiple
                accept=".jpg,.jpeg,.png,.gif,.mp4,.mov,.avi,.mkv,.webm"
                onChange={handleFileChange}
            />
        </div>
    );
};
export default EditorToolbar;
