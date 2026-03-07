import React from "react";

import { HiLink, HiPlus } from "react-icons/hi2";
import { HiUpload } from "react-icons/hi";
import { toast } from "react-hot-toast";

import { generateUniqueId } from "../../../utils/textUtils";
import { getUrlFileSize, getVideoMetadata } from "../../../utils/mediaUtils";
import { logInfo } from "../../../utils/logger";
import { PLATFORM_TABS } from "../../../constants/platformConfig";

import { MediaEditorModal } from "../media";
import PlatformTabs from "../composer/panels/PlatformTabs";
import StoryMediaList from "./StoryMediaList";
import UrlInputModal from "../../posts/post/modals/UrlInputModal";

const STORY_TABS = PLATFORM_TABS.filter((tab) =>
  ["original", "facebook", "instagram"].includes(tab.id),
);

class StoryEditor extends React.Component {
  constructor(props) {
    super(props);
    this.fileInputRef = React.createRef();
    this.state = {
      showUrlInput: false,
      urlInputValue: "",
      urlMediaType: "video",
      editingMedia: null,
      editingIndex: null,
      showAddMediaMenu: false,
    };
  }

  handleAddMediaMenuToggle = () => {
    this.setState((prev) => ({ showAddMediaMenu: !prev.showAddMediaMenu }));
  };

  handleCloseAddMediaMenu = () => {
    this.setState({ showAddMediaMenu: false });
  };

  handleImportFile = () => {
    this.handleAddMedia();
    this.handleCloseAddMediaMenu();
  };

  handleAddFromUrl = () => {
    this.setState({ showUrlInput: true, urlInputValue: "" });
    this.handleCloseAddMediaMenu();
  };

  handleCloseUrlInput = () => {
    this.setState({ showUrlInput: false });
  };

  handleAddMedia = () => {
    this.fileInputRef.current?.click();
  };

  handleSyncFromOrigin = () => {
    if (this.props.onSyncData) {
      this.props.onSyncData();
    }
  };

  handleFileSelect = async (e) => {
    const { media, setMedia } = this.props;
    const files = Array.from(e.target.files || []);

    const validFiles = files.filter(
      (f) => f.type.startsWith("video/") || f.type.startsWith("image/"),
    );

    if (files.length !== validFiles.length) {
      toast.error("Only image and video files are allowed for Stories");
    }

    if (validFiles.length === 0) return;

    const localMediaItems = await Promise.all(
      validFiles.map(async (file) => {
        const isVideo = file.type.startsWith("video/");
        let duration = 0;
        let width, height;

        if (isVideo) {
          try {
            const metadata = await getVideoMetadata(file);
            duration = metadata.duration;
            width = metadata.width;
            height = metadata.height;
          } catch (error) {
            logInfo("Failed to load video metadata", error);
            toast.error(`Cannot load video metadata for ${file.name}`);
          }
        }

        return {
          id: generateUniqueId("media"),
          file,
          url: URL.createObjectURL(file),
          type: isVideo ? "video" : "image",
          resource_type: isVideo ? "video" : "image",
          name: file.name,
          size: file.size,
          duration,
          width,
          height,
          isLocal: true,
        };
      }),
    );

    const currentMedia = media || [];
    setMedia([...currentMedia, ...localMediaItems]);

    e.target.value = "";
  };

  handleRemoveMedia = (index) => {
    const { media, setMedia } = this.props;
    const newMedia = [...media];
    newMedia.splice(index, 1);
    setMedia(newMedia);
  };

  handleEditMedia = (index) => {
    const { media } = this.props;
    const mediaItem = media[index];
    if (mediaItem) {
      this.setState({ editingMedia: mediaItem, editingIndex: index });
    }
  };


  handleCloseEditor = () => {
    this.setState({ editingMedia: null, editingIndex: null });
  };

  handleSaveEdit = (editData) => {
    const { media, setMedia } = this.props;
    const { editingIndex } = this.state;

    if (editingIndex !== null && editingIndex >= 0) {
      const updatedMedia = [...media];
      const currentItem = updatedMedia[editingIndex];

      if (editData.croppedFile && editData.croppedUrl) {
        updatedMedia[editingIndex] = {
          ...currentItem,
          url: editData.croppedUrl,
          file: editData.croppedFile,
          isLocal: true,
          editData: {
            aspectRatio: editData.aspectRatio,
            cropX: editData.cropX,
            cropY: editData.cropY,
            cropWidth: editData.cropWidth,
            cropHeight: editData.cropHeight,
            croppedFile: editData.croppedFile,
          },
        };

        if (import.meta.env.DEV) {
          logInfo(
            "StoryEditor",
            `Saved cropped image mediaId=${currentItem.id} original=${currentItem.file?.name} cropped=${editData.croppedFile.name} size=${editData.croppedFile.size}`,
          );
        }
      } else {

        updatedMedia[editingIndex] = {
          ...currentItem,
          editData,
        };
      }

      setMedia(updatedMedia);
    }

    this.handleCloseEditor();
  };

  render() {
    const {
      media,
      setMedia,
      activeTab,
      onTabChange,
      isEditMode,
      lockedPlatform,
      isUploading,
    } = this.props;
    const { showUrlInput, urlInputValue } = this.state;

    return (
      <div className="flex-1 flex flex-col bg-surface h-full overflow-hidden relative">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface shrink-0 z-10">
          <PlatformTabs
            tabs={STORY_TABS}
            activeTab={activeTab}
            onTabChange={onTabChange}
            isEditMode={isEditMode}
            lockedPlatform={lockedPlatform}
          />
          <div className="relative">
            <button
              onClick={this.handleAddMediaMenuToggle}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all bg-primary text-white hover:bg-primary-hover shadow-md shadow-primary/20 active:scale-95"
            >
              <HiPlus size={14} />
              Add Media
            </button>

            {this.state.showAddMediaMenu && (
              <>
                <div
                  className="fixed inset-0 z-[45]"
                  onClick={this.handleCloseAddMediaMenu}
                />
                <div className="absolute top-full right-0 mt-2 w-48 bg-surface border border-border rounded-lg shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                  <button
                    onClick={this.handleImportFile}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-text-main hover:bg-secondary/10 hover:text-primary transition-colors text-left"
                  >
                    <HiUpload size={16} />
                    Import File
                  </button>
                  <button
                    onClick={this.handleAddFromUrl}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-text-main hover:bg-secondary/10 hover:text-primary transition-colors text-left"
                  >
                    <HiLink size={16} />
                    Add from URL
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className=" mx-auto flex flex-col gap-6">
            <input
              ref={this.fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.mp4,.mov"
              multiple
              className="hidden"
              onChange={this.handleFileSelect}
            />

            {!media || media.length === 0 ? (
              <div
                className="flex-1 flex flex-col items-center justify-center m-8 border-2 border-dashed border-border rounded-3xl bg-surface/50 hover:bg-surface hover:border-primary/50 transition-all cursor-pointer group"
                onClick={this.handleAddMedia}
              >
                <div className="w-14 h-14 rounded-full bg-background flex items-center justify-center mb-4 shadow-sm border border-border group-hover:scale-110 transition-transform">
                  <HiUpload className="w-6 h-6 text-text-muted group-hover:text-primary transition-colors" />
                </div>
                <h3 className="text-sm font-bold text-text-main">
                  Add Media to start
                </h3>
                <p className="text-xs text-text-muted mt-1">
                  Click to upload or drag files here
                </p>
              </div>
            ) : (
              <StoryMediaList
                media={media}
                setMedia={setMedia}
                onRemoveMedia={this.handleRemoveMedia}
                onEditMedia={this.handleEditMedia}
                isUploading={isUploading}
              />
            )}
          </div>
        </div>
        <UrlInputModal
          isOpen={showUrlInput}
          onClose={this.handleCloseUrlInput}
          urlValue={urlInputValue}
          setUrlValue={(val) => this.setState({ urlInputValue: val })}
          mediaType={this.state.urlMediaType}
          setMediaType={(val) => this.setState({ urlMediaType: val })}
          onAdd={async () => {
            const { urlInputValue: url, urlMediaType } = this.state;
            if (!url) return;

            let duration = 0;
            let bytes = 0;

            if (urlMediaType === "video") {
              const meta = await getVideoMetadata(url);
              duration = meta.duration;
            }

            bytes = await getUrlFileSize(url);

            const newMediaItem = {
              id: generateUniqueId("media"),
              file: null,
              url: url,
              type: urlMediaType,
              resource_type: urlMediaType,
              duration: duration,
              bytes: bytes,
            };

            const updatedMedia = [...(media || []), newMediaItem];
            setMedia(updatedMedia);
            this.setState({ showUrlInput: false, urlInputValue: "" });
          }}
        />
        <MediaEditorModal
          key={this.state.editingMedia?.id || "media-editor"}
          isOpen={!!this.state.editingMedia}
          media={this.state.editingMedia}
          onClose={this.handleCloseEditor}
          onSave={this.handleSaveEdit}
        />
      </div>
    );
  }
}

export default StoryEditor;
