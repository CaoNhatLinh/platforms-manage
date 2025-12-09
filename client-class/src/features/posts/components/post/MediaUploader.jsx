import React, { Component } from 'react';
import { X, Play } from 'lucide-react';
import { getCloudinaryVideoThumbnail } from '@/utils/mediaHelpers';

class MediaUploader extends Component {
    render() {
        const { media, onRemoveMedia, isUploading } = this.props;
        if (media.length === 0 && !isUploading) {
            return null;
        }
        return (
            <div className="flex flex-col">
                <div className="p-4 border-t border-slate-100 bg-slate-50/50">
                    <div className="flex gap-3 overflow-x-auto pb-2 items-center">
                        {media.map((file, index) => {
                            const isVideo = file.type?.startsWith('video') || file.resource_type === 'video';
                            const rawSrc = file.url || (file instanceof File ? URL.createObjectURL(file) : file);
                            const displaySrc = isVideo ? (getCloudinaryVideoThumbnail(rawSrc, 96, 96) || rawSrc) : rawSrc;

                            return (
                                <div key={index} className="relative w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden border border-slate-200 group bg-slate-100">
                                    <img src={displaySrc} alt="preview" className="w-full h-full object-cover" />
                                    {isVideo && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                            <Play size={20} className="text-white fill-white" />
                                        </div>
                                    )}
                                    <button
                                        onClick={() => onRemoveMedia(index)}
                                        className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
                                    >
                                        <X size={12} />
                                    </button>
                                </div>
                            );
                        })}
                        {isUploading && (
                            <div className="w-24 h-24 flex-shrink-0 rounded-lg border border-slate-200 bg-white flex flex-col items-center justify-center text-slate-400">
                                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mb-2"></div>
                                <span className="text-xs">Uploading...</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }
}
export default MediaUploader;
