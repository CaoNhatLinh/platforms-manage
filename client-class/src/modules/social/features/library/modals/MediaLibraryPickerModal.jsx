import React, { Component } from "react";
import { createPortal } from "react-dom";

import {
  HiOutlineCheck,
  HiOutlineMagnifyingGlass,
  HiOutlinePhoto,
  HiOutlineXMark,
} from "react-icons/hi2";

import { ensureHttps } from "../../../utils/formatters";
import { logError } from "../../../utils/logger";
import { mediaLibraryService } from "../../../services/mediaLibraryService";

import FolderTree from "../panels/FolderTree";
import TagsSidebar from "../panels/TagsSidebar";

const DEBOUNCE_DELAY = 300;
const DEFAULT_PAGE_SIZE = 100;

class MediaLibraryPickerModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      folders: [],
      assets: [],
      selectedFolderId: null,
      selectedAssets: [],
      isLoading: false,
      searchQuery: "",
      tagFilter: [],
      availableTags: [],
    };
    this.searchTimer = null;
  }

  componentDidMount() {
    if (this.props.isOpen) {
      this.initData();
    }
  }

  componentDidUpdate(prevProps, prevState) {
    const { isOpen } = this.props;
    const { selectedFolderId, tagFilter, searchQuery } = this.state;

    if (isOpen && !prevProps.isOpen) {
      this.initData();
    }

    if (
      isOpen &&
      (selectedFolderId !== prevState.selectedFolderId ||
        tagFilter !== prevState.tagFilter)
    ) {
      this.loadAssets(selectedFolderId, searchQuery);
    }

    if (searchQuery !== prevState.searchQuery) {
      if (this.searchTimer) clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(() => {
        this.loadAssets(selectedFolderId, searchQuery);
      }, DEBOUNCE_DELAY);
    }
  }

  componentWillUnmount() {
    if (this.searchTimer) clearTimeout(this.searchTimer);
  }

  initData = () => {
    this.loadFolders();
    this.loadTags();
    this.loadAssets(this.state.selectedFolderId, this.state.searchQuery);
  };

  loadFolders = async () => {
    try {
      const result = await mediaLibraryService.getFolderTree();
      this.setState({ folders: result.data || [] });
    } catch (error) {
      logError("Failed to load folders", error);
    }
  };

  loadTags = async () => {
    try {
      const result = await mediaLibraryService.getTags();
      if (result.success) {
        const tags = Array.isArray(result.data) ? result.data : [];
        this.setState({ availableTags: tags });
      }
    } catch (error) {
      logError("Failed to load tags", error);
    }
  };

  loadAssets = async (folderId, search = "") => {
    const { filterType } = this.props;
    const { tagFilter } = this.state;

    this.setState({ isLoading: true });
    try {
      const params = {
        folderId: folderId || "root",
        sortBy: "createdAt",
        sortDir: "desc",
        page: 1,
        pageSize: DEFAULT_PAGE_SIZE,
        search: search || undefined,
      };
      if (filterType === "image") {
        params.type = "image";
      } else if (filterType === "video") {
        params.type = "video";
      }
      if (tagFilter.length > 0) {
        params.tagIds = tagFilter.join(",");
      }

      const result = await mediaLibraryService.listAssets(params);
      if (result.success && result.data) {
        this.setState({ assets: result.data || [] });
      } else {
        this.setState({ assets: result.assets || [] });
      }
    } catch (error) {
      logError("Failed to load assets", error);
      this.setState({ assets: [] });
    } finally {
      this.setState({ isLoading: false });
    }
  };

  handleFolderClick = (folderId) => {
    this.setState({ selectedFolderId: folderId });
  };

  handleTagFilterClick = (tagId) => {
    this.setState((prevState) => {
      const { tagFilter } = prevState;
      if (tagFilter.includes(tagId)) {
        return { tagFilter: tagFilter.filter((t) => t !== tagId) };
      }
      return { tagFilter: [...tagFilter, tagId] };
    });
  };

  handleAssetClick = (asset) => {
    const { maxSelect } = this.props;
    this.setState((prevState) => {
      const { selectedAssets } = prevState;
      const isSelected = selectedAssets.some((a) => a.id === asset.id);
      if (isSelected) {
        return {
          selectedAssets: selectedAssets.filter((a) => a.id !== asset.id),
        };
      } else {
        if (maxSelect && selectedAssets.length >= maxSelect) {
          return { selectedAssets: [...selectedAssets.slice(1), asset] };
        }
        return { selectedAssets: [...selectedAssets, asset] };
      }
    });
  };

  handleConfirm = () => {
    const { onSelect, onClose } = this.props;
    onSelect(this.state.selectedAssets);
    this.setState({ selectedAssets: [] });
    onClose();
  };

  handleSearchChange = (e) => {
    this.setState({ searchQuery: e.target.value });
  };

  handleSelectAllMedia = () => {
    this.handleFolderClick(null);
  };

  getFilteredAssets = () => {
    const { assets, searchQuery } = this.state;
    if (!searchQuery.trim()) return assets;
    const q = searchQuery.toLowerCase();
    return assets.filter(
      (a) =>
        a.name?.toLowerCase().includes(q) ||
        a.metadata?.fileName?.toLowerCase().includes(q) ||
        a.tagIds?.some((t) => t.toLowerCase().includes(q)),
    );
  };

  render() {
    const { isOpen, onClose, title, maxSelect } = this.props;
    const {
      folders,
      selectedFolderId,
      selectedAssets,
      isLoading,
      searchQuery,
      availableTags,
      tagFilter,
    } = this.state;

    if (!isOpen) return null;

    const filteredAssets = this.getFilteredAssets();

    return createPortal(
      <div className="fixed inset-0 z-[1000] flex items-center justify-center">
        <div
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        />

        <div className="relative bg-surface rounded-xl shadow-2xl w-[900px] max-w-[95vw] h-[600px] max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface">
            <h2 className="text-lg font-bold text-text-main">{title}</h2>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-background transition-colors text-text-secondary hover:text-text-main"
            >
              <HiOutlineXMark className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 flex min-h-0 bg-background/50">
            <div className="w-64 border-r border-border flex flex-col bg-surface shrink-0">
              <div className="p-3 border-b border-border">
                <button
                  onClick={this.handleSelectAllMedia}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all font-medium ${
                    selectedFolderId === null
                      ? "bg-primary/10 text-primary ring-1 ring-primary/20 shadow-sm"
                      : "hover:bg-background text-text-secondary hover:text-text-main"
                  }`}
                >
                  <HiOutlinePhoto className="w-4 h-4" />
                  All Media
                </button>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
                <div className="mb-2">
                  <h3 className="px-2 text-[10px] font-bold text-text-muted uppercase tracking-wider mb-2">
                    Folders
                  </h3>
                  <FolderTree
                    folders={folders}
                    selectedFolder={selectedFolderId}
                    onSelect={this.handleFolderClick}
                  />
                </div>

                <div className="my-3 border-t border-border/60 mx-2"></div>

                <div className="mb-2">
                  <TagsSidebar
                    tags={availableTags}
                    selectedTags={tagFilter}
                    onTagClick={this.handleTagFilterClick}
                    title="Filter by Tags"
                  />
                </div>
              </div>
            </div>

            <div className="flex-1 flex flex-col min-w-0 bg-background/30">
              <div className="p-3 border-b border-border bg-surface">
                <div className="relative">
                  <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                  <input
                    type="text"
                    placeholder="Search assets..."
                    value={searchQuery}
                    onChange={this.handleSearchChange}
                    className="w-full pl-9 pr-3 py-2 bg-background border border-border rounded-lg text-sm outline-none focus:ring-2 ring-primary/30 focus:border-primary transition-all"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                {isLoading ? (
                  <div className="flex items-center justify-center h-full text-text-muted animate-pulse">
                    Loading...
                  </div>
                ) : filteredAssets.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-text-muted gap-2">
                    <HiOutlinePhoto className="w-8 h-8 opacity-50" />
                    <span>No media found</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {filteredAssets.map((asset) => (
                      <AssetCard
                        key={asset.id}
                        asset={asset}
                        isSelected={selectedAssets.some(
                          (a) => a.id === asset.id,
                        )}
                        onClick={this.handleAssetClick}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-surface z-10">
            <span className="text-sm text-text-muted font-medium">
              {selectedAssets.length} selected
              {maxSelect && ` (max ${maxSelect})`}
            </span>
            <div className="flex gap-2">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-text-secondary rounded-lg hover:bg-background transition-colors border border-transparent hover:border-border"
              >
                Cancel
              </button>
              <button
                onClick={this.handleConfirm}
                disabled={selectedAssets.length === 0}
                className="px-4 py-2 text-sm font-bold bg-primary text-white rounded-lg hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow active:scale-95"
              >
                Add Selected
              </button>
            </div>
          </div>
        </div>
      </div>,
      document.body,
    );
  }
}

class AssetCard extends Component {
  handleClick = () => {
    const { asset, onClick } = this.props;
    onClick?.(asset);
  };

  render() {
    const { asset, isSelected } = this.props;
    const isVideo =
      asset.type?.includes("video") || asset.resource_type === "video";

    return (
      <div
        onClick={this.handleClick}
        className={`relative aspect-square rounded-xl overflow-hidden cursor-pointer border-2 transition-all duration-200 group ${
          isSelected
            ? "border-primary ring-[3px] ring-primary/20 shadow-lg scale-[1.02]"
            : "border-transparent hover:border-border hover:shadow-md"
        }`}
      >
        <div className="w-full h-full bg-black/5 relative">
          {isVideo ? (
            <video
              src={ensureHttps(asset.url)}
              className="w-full h-full object-cover"
              muted
            />
          ) : (
            <img
              src={ensureHttps(asset.thumbnailUrl || asset.url)}
              alt={asset.name}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          )}
        </div>

        <div
          className={`absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${isSelected ? "opacity-100" : ""}`}
        />

        <div
          className={`absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200 shadow-sm ${
            isSelected
              ? "bg-primary text-white scale-100"
              : "bg-white/90 text-transparent scale-0 group-hover:scale-100 group-hover:text-border ring-1 ring-black/5"
          }`}
        >
          <HiOutlineCheck className="w-3.5 h-3.5 stroke-[3]" />
        </div>

        {isVideo && (
          <div className="absolute top-2 left-2 bg-black/50 backdrop-blur-sm text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-1">
            Video
          </div>
        )}

        <div className="absolute bottom-0 left-0 right-0 p-2 transform translate-y-full group-hover:translate-y-0 transition-transform duration-200">
          <p className="text-white text-[10px] font-medium truncate drop-shadow-sm">
            {asset.name}
          </p>
        </div>
      </div>
    );
  }
}

export default MediaLibraryPickerModal;
