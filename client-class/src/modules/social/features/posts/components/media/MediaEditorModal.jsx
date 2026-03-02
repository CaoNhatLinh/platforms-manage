import React, { Component, createRef } from "react";
import { HiXMark, HiCheck } from "react-icons/hi2";
import { cn } from "@/shared/utils/uiUtils";
import ImageEditor from "./ImageEditor";
import VideoEditor from "./VideoEditor";

/**
 * MediaEditorModal - Modal wrapper điều phối render editor phù hợp
 * Detect media type và render ImageEditor hoặc VideoEditor
 */
class MediaEditorModal extends Component {
  constructor(props) {
    super(props);
    this.editorRef = createRef();
  }

  isVideoFile = (media) => {
    if (!media) return false;
    return (
      media.type?.startsWith("video") ||
      media.resource_type === "video" ||
      (media.file && media.file.type?.startsWith("video"))
    );
  };

  handleSave = async () => {
    const { onSave } = this.props;

    if (this.editorRef.current?.getEditData) {
      // getEditData có thể là async (ImageEditor) hoặc sync (VideoEditor)
      const editData = await this.editorRef.current.getEditData();
      onSave?.(editData);
    } else {
      onSave?.({});
    }
  };

  render() {
    const { media, onClose, isOpen } = this.props;

    if (!isOpen || !media) return null;

    const isVideo = this.isVideoFile(media);

    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="bg-surface rounded-lg shadow-lg w-full sm:max-w-4xl h-full sm:h-[90vh] flex flex-col overflow-hidden border-0 sm:border border-border animate-in zoom-in-95 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface shrink-0 z-10">
            <h2 className="text-lg font-bold text-text-main">
              {isVideo ? "Edit Video" : "Edit Image"}
            </h2>
            <button
              onClick={onClose}
              className="p-2 text-text-muted hover:text-text-main hover:bg-secondary/10 rounded-md transition-colors"
            >
              <HiXMark size={20} />
            </button>
          </div>

          {/* Editor Content */}
          <div className="flex-1 bg-black/95 overflow-hidden flex flex-col relative">
            {isVideo ? (
              <VideoEditor ref={this.editorRef} media={media} />
            ) : (
              <ImageEditor ref={this.editorRef} media={media} />
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-4 py-3 border-t border-border bg-surface shrink-0 z-10">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-text-secondary hover:text-text-main hover:bg-secondary/10 rounded-md transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={this.handleSave}
              className={cn(
                "px-6 py-2 text-white text-sm font-bold rounded-md transition-all flex items-center gap-2 shadow-sm",
                "bg-primary hover:bg-primary-hover hover:shadow-md hover:-translate-y-0.5",
              )}
            >
              <HiCheck size={16} />
              Save Changes
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default MediaEditorModal;
