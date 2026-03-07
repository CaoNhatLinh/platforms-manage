import React, { Component } from "react";

import { toast } from "react-hot-toast";
import {
  HiOutlineArchiveBoxXMark,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineArrowUturnLeft,
  HiOutlineFolder,
  HiOutlineScale,
  HiOutlineTag,
  HiOutlineTrash,
  HiOutlineXMark,
} from "react-icons/hi2";

import { Badge, TagInput } from "../../shared/ui";
import { mediaLibraryService } from "../../../services/mediaLibraryService";
import { formatDate } from "../../../utils/dateUtils";
import { formatDuration } from "../../../utils/formatters";
import { logError } from "../../../utils/logger";
import { getCloudinaryThumbnail } from "../../../utils/mediaUtils";
class AssetDetailPanel extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isEditing: false,
      editData: {
        caption: props.asset?.caption || "",
        hashtags: props.asset?.hashtags || [],
        tagIds: props.asset?.tags?.map((tag) => tag.id) || [],
      },
      allTags: [],
      newTag: "",
      assetDetail: null,
      loadingDetail: false,
    };
  }

  async componentDidMount() {
    this.fetchTags();
    this.fetchAssetDetail();
  }

  fetchAssetDetail = async () => {
    const { asset } = this.props;
    if (!asset?.id) return;

    this.setState({ loadingDetail: true });
    try {
      const response = await mediaLibraryService.getAsset(asset.id);
      if (response?.data) {
        const detail = response.data;
        this.setState({
          assetDetail: detail,
          editData: {
            caption: detail.caption || "",
            hashtags: detail.hashtags || [],
            tagIds: detail.tags?.map((tag) => tag.id) || [],
          },
        });
      }
    } catch (error) {
      logError("Failed to fetch asset detail", error);
    } finally {
      this.setState({ loadingDetail: false });
    }
  };

  fetchTags = async () => {
    try {
      const response = await mediaLibraryService.getTags();
      if (response && response.data) {
        this.setState({ allTags: response.data });
      }
    } catch (error) {
      logError("Failed to fetch tags", error);
    }
  };

  componentDidUpdate(prevProps) {
    if (prevProps.asset?.id !== this.props.asset?.id) {
      this.setState({
        isEditing: false,
        assetDetail: null,
        editData: {
          caption: this.props.asset?.caption || "",
          hashtags: this.props.asset?.hashtags || [],
          tagIds: this.props.asset?.tags?.map((tag) => tag.id) || [],
        },
      });
      this.fetchAssetDetail();
    }
  }

  handleSave = async () => {
    const { asset, onUpdate } = this.props;
    const { editData } = this.state;
    await onUpdate(asset.id, editData);
    this.setState({ isEditing: false });
  };

  handleAddTag = (tag) => {
    const tagId = typeof tag === "string" ? tag : tag.id;
    const { editData } = this.state;
    if (tagId && !editData.tagIds.includes(tagId)) {
      this.setState((prev) => ({
        editData: {
          ...prev.editData,
          tagIds: [...prev.editData.tagIds, tagId],
        },
      }));
    }
  };

  handleRemoveTag = (tag) => {
    const tagId = typeof tag === "string" ? tag : tag.id;
    this.setState((prev) => ({
      editData: {
        ...prev.editData,
        tagIds: prev.editData.tagIds.filter((id) => id !== tagId),
      },
    }));
  };

  copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success("Link copied to clipboard");
  };

  handleStartEditing = () => {
    this.setState({ isEditing: true });
  };

  handleCancelEditing = () => {
    this.setState({ isEditing: false });
  };

  handleRestore = () => {
    const { asset, onRestore } = this.props;
    onRestore(asset.id);
  };

  handleHardDelete = () => {
    const { asset, onHardDelete } = this.props;
    onHardDelete(asset.id);
  };

  handleMove = () => {
    const { asset } = this.props;
    this.props.onMove?.(asset.id);
  };

  handleArchive = () => {
    const { asset } = this.props;
    this.props.onArchive?.(asset.id);
  };

  render() {
    const { asset, onRestore, onHardDelete, onClose } = this.props;
    const { isEditing, editData } = this.state;

    if (!asset) return null;

    return (
      <div className="h-full flex flex-col bg-white border-l border-slate-100 w-[320px] lg:w-[360px] xl:w-[400px] shadow-lg animate-in slide-in-from-right duration-500 z-50">
        <div className="h-14 flex items-center justify-between px-6 border-b border-slate-100 bg-white shrink-0">
          <span className="text-sm font-semibold text-slate-900">
            Asset Details
          </span>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-900 transition-all hover:bg-slate-100 rounded-lg"
          >
            <HiOutlineXMark className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="relative group bg-slate-950 aspect-video flex items-center justify-center overflow-hidden">
            {asset.type === "video" ? (
              <video
                src={asset.url}
                poster={asset.thumbnailUrl || getCloudinaryThumbnail(asset.url)}
                className="w-full h-full object-contain"
                muted
                playsInline
                onMouseOver={(e) => e.target.play()}
                onMouseOut={(e) => e.target.pause()}
              />
            ) : (
              <img
                src={asset.url}
                alt={asset.fileName}
                className="w-full h-full object-contain transition-transform duration-700 group-hover:scale-105"
              />
            )}

            <div className="absolute top-3 left-3">
              <Badge variant={asset.type === "video" ? "info" : "neutral"}>
                {asset.type === "video" ? "Video" : "Image"}
              </Badge>
            </div>

            <a
              href={asset.url}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute bottom-3 right-3 w-9 h-9 bg-black/40 hover:bg-black/60 backdrop-blur-sm rounded-lg flex items-center justify-center text-white transition-all opacity-0 group-hover:opacity-100"
            >
              <HiOutlineArrowTopRightOnSquare className="w-5 h-5" />
            </a>
          </div>

          <div className="p-6 space-y-8">
            <div className="space-y-3">
              <div className="flex flex-col">
                <span className="text-xs font-medium text-slate-400 leading-none mb-1">
                  Name
                </span>
                <h3 className="text-sm font-semibold text-slate-900 break-all leading-snug">
                  {asset.fileName}
                </h3>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex flex-col">
                  <span className="text-xs font-medium text-slate-400 mb-0.5">
                    Created
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {formatDate(asset.createdAt)}
                  </span>
                </div>
                <div className="w-px h-6 bg-slate-100" />
                <div className="flex flex-col">
                  <span className="text-xs font-medium text-slate-400 mb-0.5">
                    Uploaded by
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {asset.uploadedBy || "System"}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <HiOutlineScale className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs font-medium text-slate-500">
                  Details
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Dimension", value: asset.dimensions || "—" },
                  { label: "File Size", value: asset.fileSize },
                  { label: "Folder", value: asset.folderName || "Root" },
                  {
                    label: "Duration",
                    value: formatDuration(asset.duration) || "—",
                  },
                  {
                    label: "Used",
                    value:
                      typeof asset.usageCount === "number"
                        ? `${asset.usageCount} ${asset.usageCount === 1 ? "time" : "times"}`
                        : "0 times",
                    highlight: asset.usageCount > 0,
                  },
                ].map((spec, i) => (
                  <div
                    key={i}
                    className={`p-3 rounded-lg space-y-1 ${spec.highlight ? "bg-blue-50 border border-blue-100" : "bg-slate-50"}`}
                  >
                    <label className="text-xs text-slate-400">
                      {spec.label}
                    </label>
                    <div
                      className={`text-xs font-medium overflow-hidden text-ellipsis ${spec.highlight ? "text-blue-700" : "text-slate-900"}`}
                    >
                      {spec.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-900 flex items-center gap-2">
                  <HiOutlineTag className="w-4 h-4 text-slate-400" />
                  Tags
                </span>
                {!isEditing && (
                  <button
                    onClick={this.handleStartEditing}
                    className="h-7 px-3 border border-slate-200 text-xs font-medium text-slate-500 hover:text-slate-900 hover:border-slate-300 rounded-md transition-all"
                  >
                    Edit
                  </button>
                )}
              </div>

              {isEditing ? (
                <div className="animate-in fade-in bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <TagInput
                    tags={this.state.allTags}
                    selectedTags={editData.tagIds.map((tagId) => {
                      const tag = this.state.allTags.find(
                        (t) => t.id === tagId,
                      );
                      return tag || { id: tagId, name: tagId, color: null };
                    })}
                    onAddTag={this.handleAddTag}
                    onRemoveTag={this.handleRemoveTag}
                  />
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {asset.tags && asset.tags.length > 0 ? (
                    asset.tags.map((tag) => (
                      <div
                        key={tag.id}
                        className="px-2.5 py-1 text-xs font-medium rounded-full flex items-center gap-1.5 border transition-colors"
                        style={{
                          backgroundColor: tag.color
                            ? `${tag.color}15`
                            : "#f1f5f9",
                          borderColor: tag.color ? `${tag.color}30` : "#e2e8f0",
                          color: tag.color || "#475569",
                        }}
                      >
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: tag.color || "#94a3b8" }}
                        />
                        {tag.name}
                      </div>
                    ))
                  ) : (
                    <div className="py-6 w-full text-center border-2 border-dashed border-slate-100 rounded-lg flex flex-col items-center justify-center gap-2">
                      <HiOutlineTag className="w-5 h-5 text-slate-200" />
                      <span className="text-xs text-slate-400">
                        No tags assigned
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-white">
          {isEditing ? (
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={this.handleCancelEditing}
                className="h-10 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 text-sm font-medium rounded-lg transition-all active:scale-95"
              >
                Cancel
              </button>
              <button
                onClick={this.handleSave}
                className="h-10 bg-slate-900 text-white hover:bg-black text-sm font-medium rounded-lg transition-all active:scale-95 shadow-sm"
              >
                Save
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {asset.isArchived ? (
                <>
                  <button
                    onClick={this.handleRestore}
                    className="flex items-center justify-center gap-2 h-10 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-sm font-medium rounded-lg transition-all active:scale-95"
                  >
                    <HiOutlineArrowUturnLeft className="w-4 h-4" />
                    Restore
                  </button>
                  <button
                    onClick={this.handleHardDelete}
                    className="flex items-center justify-center gap-2 h-10 bg-rose-50 border border-rose-200 hover:bg-rose-600 hover:text-white text-rose-600 text-sm font-medium rounded-lg transition-all active:scale-95"
                  >
                    <HiOutlineTrash className="w-4 h-4" />
                    Delete
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={this.handleMove}
                    className="flex items-center justify-center gap-2 h-10 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-sm font-medium rounded-lg transition-all active:scale-95"
                  >
                    <HiOutlineFolder className="w-4 h-4 text-slate-400" />
                    Move
                  </button>
                  <button
                    onClick={this.handleArchive}
                    className="flex items-center justify-center gap-2 h-10 bg-slate-900 text-white hover:bg-black text-sm font-medium rounded-lg transition-all active:scale-95"
                  >
                    <HiOutlineArchiveBoxXMark className="w-4 h-4 text-white/70" />
                    Archive
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }
}

export default AssetDetailPanel;
