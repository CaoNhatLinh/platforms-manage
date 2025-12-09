import React, { useMemo } from 'react';
import { X, AlertTriangle, Info } from 'lucide-react';


const SUPPORTED_FORMATS = {
    image: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'],
    video: ['.mp4', '.mov', '.avi', '.mkv', '.webm', '.m4v']
};


const validateUrlFormat = (url, expectedType) => {
    if (!url || !url.trim()) return { valid: true, error: null };

    const lowerUrl = url.toLowerCase();

    
    const isVideoUrl = SUPPORTED_FORMATS.video.some(ext => lowerUrl.includes(ext)) ||
        lowerUrl.includes('/video/') ||
        lowerUrl.includes('resource_type=video');

    
    const isImageUrl = SUPPORTED_FORMATS.image.some(ext => lowerUrl.includes(ext)) ||
        lowerUrl.includes('/image/') ||
        lowerUrl.includes('resource_type=image');

    if (expectedType === 'image' && isVideoUrl) {
        return {
            valid: false,
            error: 'This URL appears to be a video, but you selected "Image".',
            hint: `Supported image formats: ${SUPPORTED_FORMATS.image.join(', ')}`
        };
    }

    if (expectedType === 'video' && isImageUrl) {
        return {
            valid: false,
            error: 'This URL appears to be an image, but you selected "Video".',
            hint: `Supported video formats: ${SUPPORTED_FORMATS.video.join(', ')}`
        };
    }

    return { valid: true, error: null };
};

const UrlInputModal = ({
    isOpen,
    urlValue,
    setUrlValue,
    mediaType,
    setMediaType,
    onAdd,
    onClose,
    videoOnly = false
}) => {
    
    const effectiveMediaType = videoOnly ? 'video' : mediaType;

    
    const validationError = useMemo(() => {
        const result = validateUrlFormat(urlValue, effectiveMediaType);
        return result.valid ? null : result;
    }, [urlValue, effectiveMediaType]);

    if (!isOpen) return null;

    const canAdd = urlValue.trim() && (!validationError || validationError.valid);

    const handleAdd = () => {
        if (!canAdd) return;
        onAdd();
    };

    return (
        <div className="absolute inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-slate-800">
                        {videoOnly ? 'Add Video from URL' : 'Add Media from URL'}
                    </h3>
                    <button
                        onClick={onClose}
                        className="p-1 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                        <X size={20} className="text-slate-500" />
                    </button>
                </div>

                {}
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-start gap-2">
                        <Info size={16} className="text-blue-600 mt-0.5 flex-shrink-0" />
                        <div className="text-xs text-blue-700">
                            {effectiveMediaType === 'video' ? (
                                <>
                                    <p className="font-medium mb-1">Supported video formats:</p>
                                    <p>{SUPPORTED_FORMATS.video.join(', ')}</p>
                                </>
                            ) : (
                                <>
                                    <p className="font-medium mb-1">Supported image formats:</p>
                                    <p>{SUPPORTED_FORMATS.image.join(', ')}</p>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                <div className="mb-4">
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                        {videoOnly ? 'Video URL' : 'Media URL'}
                    </label>
                    <input
                        type="url"
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none transition-colors ${validationError
                            ? 'border-red-300 focus:border-red-500 bg-red-50'
                            : 'border-slate-200 focus:border-blue-500'
                            }`}
                        placeholder={videoOnly ? 'https://example.com/video.mp4' : 'https://example.com/image.jpg'}
                        value={urlValue}
                        onChange={(e) => setUrlValue(e.target.value)}
                    />

                    {}
                    {validationError && (
                        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-lg">
                            <div className="flex items-start gap-2">
                                <AlertTriangle size={14} className="text-red-500 mt-0.5 flex-shrink-0" />
                                <div className="text-xs text-red-600">
                                    <p className="font-medium">{validationError.error}</p>
                                    {validationError.hint && (
                                        <p className="mt-1 text-red-500">{validationError.hint}</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {}
                {!videoOnly && (
                    <div className="mb-6">
                        <label className="block text-xs font-medium text-slate-500 mb-1">Media Type</label>
                        <div className="flex gap-4">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="mediaType"
                                    value="image"
                                    checked={mediaType === 'image'}
                                    onChange={() => setMediaType('image')}
                                    className="text-blue-600"
                                />
                                <span className="text-sm text-slate-700">Image</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="mediaType"
                                    value="video"
                                    checked={mediaType === 'video'}
                                    onChange={() => setMediaType('video')}
                                    className="text-blue-600"
                                />
                                <span className="text-sm text-slate-700">Video</span>
                            </label>
                        </div>
                    </div>
                )}

                <div className="flex justify-end gap-2">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleAdd}
                        className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${canAdd
                            ? 'bg-blue-600 hover:bg-blue-700'
                            : 'bg-slate-300 cursor-not-allowed'
                            }`}
                        disabled={!canAdd}
                    >
                        Add Media
                    </button>
                </div>
            </div>
        </div>
    );
};

export default UrlInputModal;