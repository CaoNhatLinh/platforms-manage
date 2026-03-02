import React, { Component } from "react";
import { withRouter, withUser } from "@/shared/hoc";
import { toast } from "react-hot-toast";
import {
  Button,
  SearchInput,
  EmptyState,
  Dropdown,
  ConfirmationModal,
} from "@/shared/components/ui";
import {
  HiOutlineCloudArrowUp,
  HiOutlinePhoto,
  HiOutlineVideoCamera,
  HiOutlineViewColumns,
  HiOutlineSquares2X2,
  HiOutlineArrowsUpDown,
  HiOutlineXMark,
  HiOutlineFolder,
  HiOutlineFunnel,
  HiOutlinePlus,
} from "react-icons/hi2";
import { MdTextSnippet } from "react-icons/md";
import { mediaLibraryService } from "@/shared/services/mediaLibraryService";
import { captionTemplateService } from "@/shared/services";
import { accountGroupsService } from "@/shared/services/accountGroupsService";

import CustomDragLayer from "../features/library/components/shared/CustomDragLayer";

// Sub-components
import LibraryHeader from "../features/library/components/ui/LibraryHeader";
import LibrarySidebar from "../features/library/components/ui/LibrarySidebar";
import LibraryToolbar from "../features/library/components/ui/LibraryToolbar";
import LibraryContent from "../features/library/components/ui/LibraryContent";
import LibraryModals from "../features/library/components/modals/LibraryModals";
import TagManagementModal from "../features/library/components/modals/TagManagementModal";
import AssetDetailPanel from "../features/library/components/features/AssetDetailPanel";
import CaptionTemplatesTab from "../features/library/components/features/CaptionTemplatesTab";
import CategoryManagementModal from "../features/library/components/modals/CategoryManagementModal";
import { logError } from "@/shared/utils/logger";

// ═══════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════

class Library extends Component {
  constructor(props) {
    super(props);
    this._isMounted = false;
    this._loadId = 0; // Race condition guard for stale loadAssets responses
    this.state = {
      // Tab state
      activeTab: "media", // 'media' | 'captions'

      // Media state
      assets: [],
      folders: [],
      availableTags: [],
      selectedFolder: null, // null = root
      selectedAsset: null,
      selectedAssets: [], // Multi-select IDs
      isSelectionMode: false, // For "+ Select" toggle

      // Caption state
      captionCategories: [],
      selectedCaptionCategory: null,

      // Filters
      searchQuery: "",
      typeFilter: null, // 'image' | 'video' | 'gif' | null
      tagFilter: [], // Array of tag IDs for filtering
      groupFilter: null, // Account group filter
      accountGroups: [], // Account groups for filtering
      sortBy: "createdAt",
      sortDir: "desc",

      // Pagination
      page: 1,
      pageSize: 24,
      total: 0,
      totalPages: 1,

      // UI state
      isLoading: true,
      viewMode: "grid", // 'grid' | 'list'
      showArchived: false, // Show archived assets

      // Modals
      isUploadModalOpen: false,
      isCreateFolderModalOpen: false,
      isMoveModalOpen: false,
      isDeleteConfirmationOpen: false,
      deleteConfirmationData: null, // { type: 'asset' | 'batch', id?: string }
      isMoveConfirmationOpen: false,
      moveConfirmationData: null, // { targetFolderId, assetCount }
      isTagManagementModalOpen: false,
      isCaptionCategoryManagementOpen: false,
      // New Category Actions State
      isDeleteCategoryConfirmationOpen: false,
      deleteCategoryData: null,
      isRenameCategoryModalOpen: false,
      renamingCategoryData: { id: null, name: "" },
      isSavingCategory: false,

      // Error state
      error: null,
      hasError: false,
    };
  }

  componentDidMount() {
    this._isMounted = true;
    this.loadFolders();
    this.loadAssets();
    this.loadTags();
    this.loadCaptionMeta();
  }

  componentWillUnmount() {
    this._isMounted = false;
  }

  componentDidCatch(error, errorInfo) {
    logError("[Library] Component error", error);
    this.setState({
      error,
      hasError: true,
    });
  }

  // ═══════════════════════════════════════════════════════════════════
  // DATA LOADING
  // ═══════════════════════════════════════════════════════════════════

  loadFolders = async () => {
    try {
      const result = await mediaLibraryService.getFolderTree();
      if (result.success && this._isMounted) {
        this.setState({ folders: result.data });
      }
    } catch (error) {
      logError("Failed to load folders", error);
    }
  };

  loadAssets = async () => {
    const {
      selectedFolder,
      searchQuery,
      typeFilter,
      tagFilter,
      sortBy,
      sortDir,
      page,
      pageSize,
      showArchived,
    } = this.state;

    const loadId = ++this._loadId; // Capture current load ID for stale check
    this.setState({ isLoading: true });

    try {
      const result = await mediaLibraryService.listAssets({
        folderId: selectedFolder || "root",
        type: typeFilter,
        tagIds: tagFilter.length > 0 ? tagFilter.join(",") : undefined,
        search: typeof searchQuery === "string" ? searchQuery : "",
        sortBy,
        sortDir,
        page,
        pageSize,
        includeArchived: showArchived,
        groupId: this.state.groupFilter,
      });

      // Discard stale response if a newer loadAssets was triggered
      if (loadId !== this._loadId) return;

      if (result.success) {
        if (this._isMounted) {
          this.setState({
            assets: result.data, // now data is the items array directly
            total: result.meta.total,
            totalPages: result.meta.totalPages,
            isLoading: false,
          });
        }
      }
    } catch {
      if (loadId !== this._loadId) return;
      toast.error("Failed to load assets");
      if (this._isMounted) {
        this.setState({ isLoading: false });
      }
    }
  };

  loadTags = async () => {
    try {
      const result = await mediaLibraryService.getTags();
      if (result.success && this._isMounted) {
        // Ensure to save the entire tag object to have ID and color
        const tags = Array.isArray(result.data) ? result.data : [];
        this.setState({ availableTags: tags });
      }
    } catch (error) {
      logError("Failed to load tags", error);
    }
  };

  loadCaptionMeta = async () => {
    try {
      const response = await captionTemplateService.getCategoriesWithDetails();
      if (response.success && this._isMounted) {
        this.setState({ captionCategories: response.data || [] });
      }
    } catch (error) {
      logError("Error loading caption meta", error);
    }
  };

  loadAccountGroups = async () => {
    try {
      const res = await accountGroupsService.getGroups();
      if (this._isMounted) {
        this.setState({ accountGroups: res.data || [] });
      }
    } catch (error) {
      logError("Failed to load account groups", error);
    }
  };

  // ═══════════════════════════════════════════════════════════════════
  // HANDLERS
  // ═══════════════════════════════════════════════════════════════════

  handleTabChange = (tab) => {
    this.setState({ activeTab: tab }, () => {
      // Reload data khi chuyển về tab media
      if (tab === "media") {
        this.loadAssets();
      }
    });
  };

  handleFolderSelect = (folderId) => {
    this.setState(
      {
        selectedFolder: folderId === "__ROOT__" ? null : folderId,
        selectedAsset: null,
        selectedAssets: [],
        page: 1,
      },
      () => {
        this.loadAssets();
      },
    );
  };

  handleCaptionCategorySelect = (category) => {
    this.setState({ selectedCaptionCategory: category });
  };

  handleDeleteCaptionCategory = (category) => {
    this.setState({
      isDeleteCategoryConfirmationOpen: true,
      deleteCategoryData: category,
    });
  };

  handleEditCaptionCategory = (category) => {
    const id = typeof category === "object" ? category.id : null;
    const name = typeof category === "object" ? category.name : category;

    if (!id) {
      toast.error("Cannot edit legacy categories");
      return;
    }

    this.setState({
      isRenameCategoryModalOpen: true,
      renamingCategoryData: { id, name },
    });
  };

  handleAssetSelect = (asset) => {
    if (this.state.isSelectionMode) {
      // If in selection mode, clicking selects/deselects
      this.handleMultiSelect(
        asset.id,
        !this.state.selectedAssets.includes(asset.id),
      );
    } else {
      // Normal mode - view details
      this.setState({ selectedAsset: asset });
    }
  };

  handleMultiSelect = (assetId, isSelected) => {
    this.setState((prev) => ({
      selectedAssets: isSelected
        ? [...prev.selectedAssets, assetId]
        : prev.selectedAssets.filter((id) => id !== assetId),
    }));
  };

  toggleSelectionMode = () => {
    this.setState((prev) => ({
      isSelectionMode: !prev.isSelectionMode,
      selectedAssets: [], // Clear selection when toggling
    }));
  };

  handleSearch = (query) => {
    const searchValue = typeof query === "string" ? query : "";
    this.setState({ searchQuery: searchValue, page: 1 }, () =>
      this.loadAssets(),
    );
  };

  handleTypeFilter = (type) => {
    const newType = this.state.typeFilter === type ? null : type;
    this.setState({ typeFilter: newType, page: 1 }, () => this.loadAssets());
  };

  handleSort = (sortBy, sortDir) => {
    this.setState({ sortBy, sortDir, page: 1 }, () => this.loadAssets());
  };

  handlePageChange = (newPage) => {
    this.setState({ page: newPage }, () => this.loadAssets());
  };

  handleTagFilterClick = (tagId) => {
    this.setState(
      (prev) => {
        const newTags = prev.tagFilter.includes(tagId)
          ? prev.tagFilter.filter((t) => t !== tagId)
          : [...prev.tagFilter, tagId];
        return { tagFilter: newTags, page: 1 };
      },
      () => this.loadAssets(),
    );
  };

  handleGroupFilter = (groupId) => {
    this.setState({ groupFilter: groupId, page: 1 }, () => this.loadAssets());
  };

  // ═══════════════════════════════════════════════════════════════════
  // ACTIONS
  // ═══════════════════════════════════════════════════════════════════

  handleUploadComplete = (newAssets) => {
    this.setState({ isUploadModalOpen: false });
    this.loadAssets();
    toast.success(`Uploaded ${newAssets.length} file(s)`);
  };

  handleCreateFolder = async (name, parentId = null) => {
    try {
      const result = await mediaLibraryService.createFolder({
        name,
        parentId: parentId ?? this.state.selectedFolder,
      });

      if (result.success) {
        if (this._isMounted) {
          this.setState({
            isCreateFolderModalOpen: false,
            createFolderParentId: null,
          });
        }
        this.loadFolders();
        toast.success("Folder created");
      }
    } catch {
      toast.error("Failed to create folder");
    }
  };

  handleCreateSubfolder = (parentId) => {
    this.setState({
      isCreateFolderModalOpen: true,
      createFolderParentId: parentId,
    });
  };

  handleTagChange = () => {
    // Reload tags and assets when tags are modified
    this.loadTags();
    this.loadAssets();
  };

  handleSaveCategoryRename = async () => {
    const { renamingCategoryData } = this.state;
    if (!renamingCategoryData.id || !renamingCategoryData.name.trim()) return;

    this.setState({ isSavingCategory: true });
    try {
      const result = await captionTemplateService.updateCategory(
        renamingCategoryData.id,
        {
          name: renamingCategoryData.name,
        },
      );

      if (result.success) {
        toast.success("Category renamed");
        this.setState({
          isRenameCategoryModalOpen: false,
          isSavingCategory: false,
        });
        this.loadCaptionMeta();
      } else {
        toast.error(result.message || "Failed to rename category");
        this.setState({ isSavingCategory: false });
      }
    } catch (error) {
      logError("Error", error);
      toast.error("Failed to rename category");
      this.setState({ isSavingCategory: false });
    }
  };

  performDeleteCategory = async () => {
    const { deleteCategoryData } = this.state;
    const id =
      typeof deleteCategoryData === "object" ? deleteCategoryData.id : null;

    if (!id) return;

    try {
      const result = await captionTemplateService.deleteCategory(id);
      if (result.success) {
        toast.success("Category deleted");
        this.loadCaptionMeta();
        if (
          this.state.selectedCaptionCategory ===
          (typeof deleteCategoryData === "object"
            ? deleteCategoryData.name
            : deleteCategoryData)
        ) {
          this.setState({ selectedCaptionCategory: null });
        }
      } else {
        toast.error(result.message || "Failed to delete category");
      }
    } catch (error) {
      logError("Error", error);
      toast.error("Failed to delete category");
    }
  };

  handleDeleteAsset = (assetId) => {
    this.setState({
      isDeleteConfirmationOpen: true,
      deleteConfirmationData: { type: "asset", id: assetId },
    });
  };

  handleArchiveAsset = (assetId) => {
    this.setState({
      isDeleteConfirmationOpen: true,
      deleteConfirmationData: { type: "archive", id: assetId },
    });
  };

  handleUpdateAsset = async (assetId, data) => {
    try {
      const result = await mediaLibraryService.updateAsset(assetId, data);
      if (result.success) {
        this.setState((prev) => ({
          assets: prev.assets.map((a) => (a.id === assetId ? result.data : a)),
          selectedAsset:
            prev.selectedAsset?.id === assetId
              ? result.data
              : prev.selectedAsset,
        }));
        toast.success("Asset updated");
      }
    } catch {
      toast.error("Failed to update asset");
    }
  };

  handleBatchDelete = () => {
    const { selectedAssets } = this.state;
    if (selectedAssets.length === 0) return;

    this.setState({
      isDeleteConfirmationOpen: true,
      deleteConfirmationData: { type: "batch" },
    });
  };

  handleBatchArchive = async () => {
    const { selectedAssets, assets } = this.state;
    if (selectedAssets.length === 0) return;

    try {
      // Performance: Combine filter + map into single reduce iteration
      const unarchivedIds = assets.reduce((acc, asset) => {
        if (selectedAssets.includes(asset.id) && !asset.isArchived) {
          acc.push(asset.id);
        }
        return acc;
      }, []);

      for (const assetId of unarchivedIds) {
        await mediaLibraryService.archiveAsset(assetId);
      }
      toast.success(`Archived ${unarchivedIds.length} assets`);
      this.setState({ selectedAssets: [], page: 1 }, () => {
        this.loadAssets(); // Refresh the list
      });
    } catch {
      toast.error("Failed to archive assets");
    }
  };

  handleBatchRestore = async () => {
    const { selectedAssets, assets } = this.state;
    if (selectedAssets.length === 0) return;

    try {
      // Performance: Combine filter + map into single reduce iteration
      const archivedIds = assets.reduce((acc, asset) => {
        if (selectedAssets.includes(asset.id) && asset.isArchived) {
          acc.push(asset.id);
        }
        return acc;
      }, []);

      for (const assetId of archivedIds) {
        await mediaLibraryService.restoreAsset(assetId);
      }
      toast.success(`Restored ${archivedIds.length} assets`);
      this.setState({ selectedAssets: [], page: 1 }, () => {
        this.loadAssets(); // Refresh the list
      });
    } catch {
      toast.error("Failed to restore assets");
    }
  };

  handleConfirmDelete = async () => {
    const { deleteConfirmationData } = this.state;

    if (deleteConfirmationData.type === "asset") {
      await this.performDeleteAsset(deleteConfirmationData.id);
    } else if (deleteConfirmationData.type === "archive") {
      await this.performDeleteAsset(deleteConfirmationData.id);
    } else if (deleteConfirmationData.type === "batch") {
      await this.performBatchDelete();
    }

    this.setState({
      isDeleteConfirmationOpen: false,
      deleteConfirmationData: null,
    });
  };

  performDeleteAsset = async (assetId) => {
    try {
      await mediaLibraryService.archiveAsset(assetId);
      this.setState((prev) => ({
        assets: prev.assets.filter((a) => a.id !== assetId),
        selectedAsset:
          prev.selectedAsset?.id === assetId ? null : prev.selectedAsset,
      }));
      toast.success("Asset deleted");
    } catch {
      toast.error("Failed to delete asset");
    }
  };

  handleBatchMove = (targetFolderId) => {
    const { selectedAssets } = this.state;
    if (selectedAssets.length === 0) return;

    this.setState({
      isMoveConfirmationOpen: true,
      moveConfirmationData: {
        targetFolderId,
        assetCount: selectedAssets.length,
      },
    });
  };

  handleMoveAssetSingle = (assetId) => {
    // Ensure the asset is selected so it works with the batch move logic
    this.setState({
      selectedAssets: [assetId],
      isMoveModalOpen: true,
    });
  };

  handleConfirmMove = async () => {
    const { moveConfirmationData } = this.state;
    const { selectedAssets } = this.state;

    try {
      await mediaLibraryService.batchMoveAssets(
        selectedAssets,
        moveConfirmationData.targetFolderId,
      );
      toast.success(`Moved ${selectedAssets.length} assets`);

      // Close modal, refresh and clear selection
      this.setState({
        isMoveModalOpen: false,
        isMoveConfirmationOpen: false,
        moveConfirmationData: null,
        selectedAssets: [],
        selectedAsset: null,
      });

      // Reload assets (they might disappear from current view if folder changed)
      this.loadAssets();
    } catch {
      toast.error("Failed to move assets");
      this.setState({
        isMoveConfirmationOpen: false,
        moveConfirmationData: null,
      });
    }
  };

  handleToggleShowArchived = () => {
    this.setState(
      (prev) => ({
        showArchived: !prev.showArchived,
        page: 1, // Reset to first page
      }),
      () => this.loadAssets(),
    );
  };

  handleRestoreAsset = async (assetId) => {
    try {
      await mediaLibraryService.restoreAsset(assetId);
      this.setState((prev) => ({
        assets: prev.assets.filter((a) => a.id !== assetId),
        selectedAsset:
          prev.selectedAsset?.id === assetId ? null : prev.selectedAsset,
      }));
      toast.success("Asset restored");
    } catch {
      toast.error("Failed to restore asset");
    }
  };

  handleHardDeleteAsset = async (assetId) => {
    try {
      await mediaLibraryService.hardDeleteAsset(assetId);
      this.setState((prev) => ({
        assets: prev.assets.filter((a) => a.id !== assetId),
        selectedAsset:
          prev.selectedAsset?.id === assetId ? null : prev.selectedAsset,
      }));
      toast.success("Asset permanently deleted");
    } catch {
      toast.error("Failed to delete asset");
    }
  };

  handleCloseModal = (modalType) => {
    const modalStateMap = {
      upload: { isUploadModalOpen: false },
      createFolder: {
        isCreateFolderModalOpen: false,
        createFolderParentId: null,
      },
      move: { isMoveModalOpen: false },
      delete: { isDeleteConfirmationOpen: false, deleteConfirmationData: null },
      moveConfirm: {
        isMoveConfirmationOpen: false,
        moveConfirmationData: null,
      },
    };

    this.setState(modalStateMap[modalType] || {});
  };

  render() {
    const {
      activeTab,
      assets,
      folders,
      availableTags,
      selectedFolder,
      selectedAsset,
      selectedAssets,
      captionCategories,
      selectedCaptionCategory,
      typeFilter,
      tagFilter,
      sortBy,
      sortDir,
      viewMode,
      page,
      total,
      totalPages,
      isLoading,
      showArchived,
      isSelectionMode,
      isUploadModalOpen,
      isCreateFolderModalOpen,
      isMoveModalOpen,
      isDeleteConfirmationOpen,
      isMoveConfirmationOpen,
      deleteConfirmationData,
      moveConfirmationData,
      isTagManagementModalOpen,
      error,
      hasError,
    } = this.state;

    // Error boundary fallback
    if (hasError) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <h2 className="text-xl font-bold text-[var(--color-error)] mb-2">
              Something went wrong
            </h2>
            <p className="text-[var(--color-text-secondary)] mb-4">
              {error?.message || "An unexpected error occurred"}
            </p>
            <Button onClick={() => window.location.reload()}>
              Reload Page
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div className="absolute inset-0 pt-16 flex flex-col w-full bg-[var(--color-background)] overflow-hidden">
        <CustomDragLayer />
        <>
          <LibraryHeader
            activeTab={activeTab}
            showArchived={showArchived}
            isSelectionMode={isSelectionMode}
            selectedAssets={selectedAssets}
            onTabChange={this.handleTabChange}
            onToggleShowArchived={this.handleToggleShowArchived}
            onToggleSelectionMode={this.toggleSelectionMode}
          />

          <div className="flex-1 flex min-h-0 overflow-hidden">
            <LibrarySidebar
              activeTab={activeTab}
              folders={folders}
              selectedFolder={selectedFolder}
              availableTags={availableTags}
              tagFilter={tagFilter}
              captionCategories={captionCategories}
              selectedCaptionCategory={selectedCaptionCategory}
              onSearch={this.handleSearch}
              onFolderSelect={this.handleFolderSelect}
              onTagFilterClick={this.handleTagFilterClick}
              onCreateFolder={() =>
                this.setState({ isCreateFolderModalOpen: true })
              }
              onCaptionCategorySelect={this.handleCaptionCategorySelect}
              onManageCategories={() =>
                this.setState({ isCaptionCategoryManagementOpen: true })
              }
              onEditCategory={this.handleEditCaptionCategory}
              onDeleteCategory={this.handleDeleteCaptionCategory}
              onUploadClick={() => this.setState({ isUploadModalOpen: true })}
              onFolderReload={this.loadFolders}
              onCreateSubfolder={this.handleCreateSubfolder}
            />

            <div className="flex-1 flex flex-col min-w-0 bg-[var(--color-background)] min-h-0 border-l border-[var(--color-border)]">
              {activeTab === "media" ? (
                <div className="flex-1 flex flex-col min-h-0">
                  <LibraryToolbar
                    sortBy={sortBy}
                    sortDir={sortDir}
                    viewMode={viewMode}
                    typeFilter={typeFilter}
                    availableTags={availableTags}
                    tagFilter={tagFilter}
                    onSearch={this.handleSearch}
                    onTypeFilter={this.handleTypeFilter}
                    onSort={this.handleSort}
                    onTagClick={this.handleTagFilterClick}
                    onViewModeChange={(mode) =>
                      this.setState({ viewMode: mode })
                    }
                    isSelectionMode={isSelectionMode}
                    selectedAssets={selectedAssets}
                    onToggleSelectionMode={this.toggleSelectionMode}
                  />

                  <LibraryContent
                    activeTab={activeTab}
                    assets={assets}
                    availableTags={availableTags}
                    isLoading={isLoading}
                    viewMode={viewMode}
                    selectedAsset={selectedAsset}
                    selectedAssets={selectedAssets}
                    page={page}
                    total={total}
                    totalPages={totalPages}
                    selectedCaptionCategory={selectedCaptionCategory}
                    onCaptionCategorySelect={this.handleCaptionCategorySelect}
                    onAssetSelect={this.handleAssetSelect}
                    onMultiSelect={this.handleMultiSelect}
                    onDeleteAsset={this.handleDeleteAsset}
                    onRestoreAsset={this.handleRestoreAsset}
                    onPageChange={this.handlePageChange}
                    onBatchArchive={this.handleBatchArchive}
                    onBatchDelete={this.handleBatchDelete}
                    onUploadClick={() =>
                      this.setState({ isUploadModalOpen: true })
                    }
                    onMoveModalOpen={() =>
                      this.setState({ isMoveModalOpen: true })
                    }
                  />
                </div>
              ) : (
                <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                  <CaptionTemplatesTab
                    categories={captionCategories}
                    categoryFilter={selectedCaptionCategory}
                    onCategoryChange={this.loadCaptionMeta}
                  />
                </div>
              )}
            </div>

            {selectedAsset && activeTab === "media" && !isSelectionMode && (
              <div className="w-[320px] xl:w-[380px] border-l border-[var(--color-border)] bg-[var(--color-surface)] flex-shrink-0 z-10 shadow-lg relative transition-all duration-300">
                <AssetDetailPanel
                  asset={selectedAsset}
                  onUpdate={this.handleUpdateAsset}
                  onDelete={this.handleDeleteAsset}
                  onMove={this.handleMoveAssetSingle}
                  onArchive={this.handleArchiveAsset}
                  onRestore={this.handleRestoreAsset}
                  onClose={() => this.setState({ selectedAsset: null })}
                />
              </div>
            )}
          </div>

          <LibraryModals
            isUploadModalOpen={isUploadModalOpen}
            isCreateFolderModalOpen={isCreateFolderModalOpen}
            isMoveModalOpen={isMoveModalOpen}
            isDeleteConfirmationOpen={isDeleteConfirmationOpen}
            isMoveConfirmationOpen={isMoveConfirmationOpen}
            deleteConfirmationData={deleteConfirmationData}
            moveConfirmationData={moveConfirmationData}
            selectedAssets={selectedAssets}
            selectedFolder={selectedFolder}
            onUploadComplete={this.handleUploadComplete}
            onCreateFolder={this.handleCreateFolder}
            onConfirmDelete={this.handleConfirmDelete}
            onConfirmMove={this.handleConfirmMove}
            onBatchMove={this.handleBatchMove}
            onCloseModal={this.handleCloseModal}
          />

          <TagManagementModal
            isOpen={isTagManagementModalOpen}
            onClose={() => this.setState({ isTagManagementModalOpen: false })}
            onTagChange={this.handleTagChange}
          />

          <CategoryManagementModal
            isOpen={this.state.isCaptionCategoryManagementOpen}
            onClose={() =>
              this.setState({ isCaptionCategoryManagementOpen: false })
            }
            onCategoryChange={this.loadCaptionMeta}
          />

          {/* Delete Category Confirmation */}
          <ConfirmationModal
            isOpen={this.state.isDeleteCategoryConfirmationOpen}
            onClose={() =>
              this.setState({
                isDeleteCategoryConfirmationOpen: false,
                deleteCategoryData: null,
              })
            }
            onConfirm={async () => {
              await this.performDeleteCategory();
              this.setState({
                isDeleteCategoryConfirmationOpen: false,
                deleteCategoryData: null,
              });
            }}
            title="Delete Category"
            message={`Are you sure you want to delete "${this.state.deleteCategoryData ? (typeof this.state.deleteCategoryData === "object" ? this.state.deleteCategoryData.name : this.state.deleteCategoryData) : ""}"? Templates in this category will become uncategorized.`}
            confirmText="Delete"
            variant="danger"
          />

          {/* Rename Category Modal */}
          {this.state.isRenameCategoryModalOpen && (
            <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="bg-white rounded-xl shadow-lg w-full max-w-sm mx-4 overflow-hidden animate-in zoom-in-95 duration-300 border border-slate-200">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Rename Category
                  </h3>
                  <button
                    onClick={() =>
                      this.setState({ isRenameCategoryModalOpen: false })
                    }
                    className="p-1 text-slate-400 hover:text-slate-700 transition-colors rounded-md hover:bg-slate-100"
                  >
                    <HiOutlineXMark size={18} />
                  </button>
                </div>
                <div className="p-6">
                  <label className="block text-xs font-medium text-slate-600 mb-2">
                    Category Name
                  </label>
                  <input
                    type="text"
                    value={this.state.renamingCategoryData.name}
                    onChange={(e) =>
                      this.setState({
                        renamingCategoryData: {
                          ...this.state.renamingCategoryData,
                          name: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 transition-all"
                    autoFocus
                    onKeyDown={(e) =>
                      e.key === "Enter" && this.handleSaveCategoryRename()
                    }
                  />
                </div>
                <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    onClick={() =>
                      this.setState({ isRenameCategoryModalOpen: false })
                    }
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={this.handleSaveCategoryRename}
                    disabled={this.state.isSavingCategory}
                    className="px-5 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-all disabled:opacity-50 shadow-sm"
                  >
                    {this.state.isSavingCategory ? "Saving..." : "Save"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      </div>
    );
  }
}
const LibraryWithRouter = withRouter(withUser(Library));
export default LibraryWithRouter;
