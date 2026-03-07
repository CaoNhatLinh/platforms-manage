import React, { Component } from "react";

import {
  HiOutlineCheck,
  HiOutlinePhoto,
  HiOutlinePlay,
  HiOutlineVideoCamera,
} from "react-icons/hi2";

import Badge from "../../shared/ui/Badge";
import { ASSET_TYPES, MEDIA_GRID_CONFIG } from "../../../constants/library";
import { formatDate } from "../../../utils/dateUtils";
import { formatDuration } from "../../../utils/formatters";
import { ensureHttps, getCloudinaryThumbnail } from "../../../utils/mediaUtils";
import { cn } from "../../../utils/uiUtils";

const MAX_VISIBLE_TAGS = 3;

const BADGE_COMMON_CLASSES =
  "text-[10px] px-1.5 py-0.5 h-auto backdrop-blur-md shadow-sm border-0 font-semibold tracking-wide bg-black/60 text-white rounded-[var(--radius-sm)]";

class MediaGrid extends Component {
  handleClick = (asset, e) => {
    const { selectedAssets = [], onMultiSelect, onSelect } = this.props;

    if (e.ctrlKey || e.metaKey) {
      const isSelected = selectedAssets.includes(asset.id);
      onMultiSelect?.(asset.id, !isSelected);
    } else {
      onSelect?.(asset);
    }
  };

  handleGridItemClick = (e) => {
    const assetId = e.currentTarget.dataset.assetId;
    const { assets = [] } = this.props;
    const asset = assets.find((a) => a.id === assetId);
    if (asset) this.handleClick(asset, e);
  };

  handleMultiSelectClick = (e) => {
    e.stopPropagation();
    const assetId = e.currentTarget.dataset.assetId;
    const { selectedAssets = [], onMultiSelect } = this.props;
    const isMultiSelected = selectedAssets.includes(assetId);
    onMultiSelect?.(assetId, !isMultiSelected);
  };

  getTypeBadge = (asset) => {
    if (asset.type === ASSET_TYPES.VIDEO) {
      const label = asset.tags?.includes("Reel") ? "REEL" : "VIDEO";
      return (
        <Badge variant="custom" className={BADGE_COMMON_CLASSES}>
          {label}
        </Badge>
      );
    }
    if (asset.type === ASSET_TYPES.GIF) {
      return (
        <Badge variant="custom" className={BADGE_COMMON_CLASSES}>
          GIF
        </Badge>
      );
    }
    return (
      <Badge variant="custom" className={BADGE_COMMON_CLASSES}>
        IMG
      </Badge>
    );
  };

  getAssetTags = (asset) => {
    const { availableTags = [] } = this.props;
    if (Array.isArray(asset.tags) && typeof asset.tags[0] === "object") {
      return asset.tags;
    }
    if (Array.isArray(asset.tagIds)) {
      return asset.tagIds
        .map((id) => availableTags.find((t) => t.id === id))
        .filter(Boolean);
    }
    if (Array.isArray(asset.tags)) {
      return asset.tags
        .map((tag) => {
          if (typeof tag === "string") {
            return (
              availableTags.find((t) => t.name === tag) || {
                name: tag,
                color: "#94a3b8",
              }
            );
          }
          return tag;
        })
        .filter(Boolean);
    }
    return [];
  };

  renderGridItem = (asset) => {
    const { selectedAsset, selectedAssets = [], onMultiSelect } = this.props;
    const isSelected = selectedAsset?.id === asset.id;
    const isMultiSelected = selectedAssets.includes(asset.id);
    const tags = this.getAssetTags(asset);

    return (
      <div
        key={asset.id}
        data-asset-id={asset.id}
        className={cn(
          "group relative cursor-pointer transition-all duration-200 bg-[var(--color-surface)] border flex flex-col h-full select-none rounded-[var(--radius-xl)] overflow-hidden",
          isSelected
            ? "border-[var(--color-primary)] ring-1 ring-[var(--color-primary)] shadow-md z-10"
            : "border-[var(--color-border)] hover:border-[var(--color-text-secondary)] hover:shadow-sm",
          isMultiSelected
            ? "bg-[var(--color-secondary)] border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]"
            : "",
        )}
        onClick={this.handleGridItemClick}
      >
        <div
          className={cn(
            "absolute top-3 left-3 z-20 w-5 h-5 rounded-[var(--radius-md)] border transition-all flex items-center justify-center cursor-pointer",
            isMultiSelected
              ? "bg-[var(--color-primary)] border-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-sm"
              : "bg-[var(--color-surface)]/90 backdrop-blur-sm border-[var(--color-border)] opacity-0 group-hover:opacity-100 hover:border-[var(--color-primary)]",
          )}
          data-asset-id={asset.id}
          onClick={this.handleMultiSelectClick}
        >
          {isMultiSelected && (
            <HiOutlineCheck className="w-3.5 h-3.5 stroke-[3]" />
          )}
        </div>

        <div className="aspect-square bg-[var(--color-secondary)] relative overflow-hidden">
          {(() => {
            const thumbnailSrc = asset.thumbnailUrl
              ? ensureHttps(asset.thumbnailUrl)
              : asset.type === ASSET_TYPES.VIDEO
                ? getCloudinaryThumbnail(asset.url)
                : ensureHttps(asset.url);
            return thumbnailSrc ? (
              <img
                src={thumbnailSrc}
                alt={asset.fileName}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[var(--color-text-muted)] bg-[var(--color-secondary)]">
                {asset.type === ASSET_TYPES.VIDEO ? (
                  <HiOutlineVideoCamera className="w-10 h-10" />
                ) : (
                  <HiOutlinePhoto className="w-10 h-10" />
                )}
              </div>
            );
          })()}

          <div className="absolute top-3 right-3 z-10">
            {this.getTypeBadge(asset)}
          </div>

          {asset.type === ASSET_TYPES.VIDEO && asset.duration && (
            <div className="absolute bottom-3 right-3">
              <span className="px-2 py-0.5 bg-black/80 backdrop-blur-sm text-white text-[10px] font-medium rounded-[var(--radius-sm)]">
                {formatDuration(asset.duration)}
              </span>
            </div>
          )}

          {asset.type === ASSET_TYPES.VIDEO && (
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <div className="w-12 h-12 bg-white/90 backdrop-blur-sm rounded-full shadow-lg flex items-center justify-center">
                <HiOutlinePlay className="w-5 h-5 text-slate-900 ml-0.5" />
              </div>
            </div>
          )}
        </div>

        <div className="p-3 flex flex-col gap-2 bg-[var(--color-surface)]">
          <p
            className="text-xs font-medium text-[var(--color-text-main)] truncate leading-tight"
            title={asset.fileName}
          >
            {asset.fileName}
          </p>

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-0.5">
              {tags.slice(0, MAX_VISIBLE_TAGS).map((tag, idx) => (
                <span
                  key={idx}
                  className="text-[9px] px-1.5 py-0.5 rounded-full font-medium"
                  style={{
                    backgroundColor: (tag.color || "#94a3b8") + "20",
                    color: tag.color || "#94a3b8",
                    border: `1px solid ${(tag.color || "#94a3b8") + "30"}`,
                  }}
                >
                  {tag.name}
                </span>
              ))}
              {tags.length > MAX_VISIBLE_TAGS && (
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium">
                  +{tags.length - MAX_VISIBLE_TAGS}
                </span>
              )}
            </div>
          )}

          <div className="flex items-center justify-between text-[10px] text-[var(--color-text-muted)] mt-auto pt-1">
            <div className="flex items-center gap-1.5">
              {asset.dimensions && (
                <span className="font-mono bg-[var(--color-secondary)] px-1.5 py-0.5 rounded-[var(--radius-sm)] border border-[var(--color-border)]">
                  {asset.dimensions}
                </span>
              )}
              {typeof asset.usageCount === "number" && asset.usageCount > 0 && (
                <span
                  className="font-medium text-[var(--color-primary)] bg-[var(--color-primary)]/10 px-1.5 py-0.5 rounded-[var(--radius-sm)]"
                  title="Times used"
                >
                  ✓ {asset.usageCount}
                </span>
              )}
            </div>
            <span className="font-mono">{asset.fileSize}</span>
          </div>
        </div>
      </div>
    );
  };

  renderListItem = (asset) => {
    const { selectedAsset, selectedAssets = [], onMultiSelect } = this.props;
    const isSelected = selectedAsset?.id === asset.id;
    const isMultiSelected = selectedAssets.includes(asset.id);

    return (
      <div
        key={asset.id}
        data-asset-id={asset.id}
        className={cn(
          "group flex items-center gap-6 py-4 px-6 cursor-pointer transition-all border-b border-l-[3px]",
          isSelected
            ? "bg-[var(--color-secondary)] border-l-[var(--color-primary)] border-b-[var(--color-border)]"
            : "border-l-transparent border-b-[var(--color-border-subtle)] hover:bg-[var(--color-secondary)]/50 hover:border-l-[var(--color-text-muted)]",
          isMultiSelected ? "bg-[var(--color-secondary)]" : "",
        )}
        onClick={this.handleGridItemClick}
      >
        <div className="shrink-0">
          <div
            className={cn(
              "w-5 h-5 rounded-[var(--radius-md)] border transition-all flex items-center justify-center cursor-pointer",
              isMultiSelected
                ? "bg-[var(--color-primary)] border-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-sm"
                : "bg-[var(--color-surface)] border-[var(--color-border)] group-hover:border-[var(--color-text-secondary)]",
            )}
            data-asset-id={asset.id}
            onClick={this.handleMultiSelectClick}
          >
            {isMultiSelected && (
              <HiOutlineCheck className="w-3.5 h-3.5 stroke-[3]" />
            )}
          </div>
        </div>

        <div className="flex-1 min-w-0 flex items-center gap-5">
          <div className="w-14 h-14 shrink-0 bg-[var(--color-secondary)] relative overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] transition-all duration-300 group-hover:shadow-sm">
            {(() => {
              const thumbnailSrc = asset.thumbnailUrl
                ? ensureHttps(asset.thumbnailUrl)
                : asset.type === ASSET_TYPES.VIDEO
                  ? getCloudinaryThumbnail(asset.url)
                  : ensureHttps(asset.url);
              return thumbnailSrc ? (
                <img
                  src={thumbnailSrc}
                  alt=""
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[var(--color-text-muted)]">
                  {asset.type === ASSET_TYPES.VIDEO ? (
                    <HiOutlineVideoCamera className="w-6 h-6" />
                  ) : (
                    <HiOutlinePhoto className="w-6 h-6" />
                  )}
                </div>
              );
            })()}
          </div>

          <div className="min-w-0 flex flex-col gap-1.5">
            <p className="text-sm font-medium text-[var(--color-text-main)] truncate leading-none">
              {asset.fileName}
            </p>
            <div className="flex items-center gap-2">
              {this.getTypeBadge(asset)}
              {asset.dimensions && (
                <span className="text-xs font-mono text-[var(--color-text-secondary)] bg-[var(--color-secondary)] px-1.5 py-0.5 rounded-[var(--radius-sm)] border border-[var(--color-border)]">
                  {asset.dimensions}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="shrink-0 text-right flex flex-col gap-1 w-36">
          <span className="text-xs text-[var(--color-text-secondary)] font-mono">
            {formatDate(asset.createdAt)}
          </span>
          <div className="flex items-center justify-end gap-2">
            <span className="text-xs text-[var(--color-text-muted)] font-mono">
              {asset.fileSize}
            </span>
            {typeof asset.usageCount === "number" && asset.usageCount > 0 && (
              <span
                className="text-xs font-semibold text-[var(--color-primary)] bg-[var(--color-primary)]/10 px-2 py-0.5 rounded-full"
                title="Times used"
              >
                ✓ {asset.usageCount}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  render() {
    const { assets = [], viewMode = "grid" } = this.props;

    if (viewMode === "list") {
      return (
        <div className="divide-y divide-slate-100 bg-white">
          {assets.map((asset) => this.renderListItem(asset))}
        </div>
      );
    }

    return (
      <div className={`grid ${MEDIA_GRID_CONFIG.THUMBNAIL_DENSITY} gap-5 p-1`}>
        {assets.map((asset) => this.renderGridItem(asset))}
      </div>
    );
  }
}

export default MediaGrid;
