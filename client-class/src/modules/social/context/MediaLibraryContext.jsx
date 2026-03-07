import React, { Component, createContext } from "react";

import PropTypes from "prop-types";

import { mediaLibraryService } from "../services/mediaLibraryService";
import { handleError } from "../utils/errorHandler";
import { logError } from "../utils/logger";

export const MediaLibraryContext = createContext();

const DEFAULT_PAGE_SIZE = 20;

export class MediaLibraryProvider extends Component {
  constructor(props) {
    super(props);

    this.state = {
      assets: [],
      folders: [],
      selectedAssets: [],
      currentFolder: null,
      currentPage: 1,
      totalPages: 1,
      totalAssets: 0,
      pageSize: DEFAULT_PAGE_SIZE,
      searchQuery: "",
      filterType: "all",
      sortBy: "createdAt",
      sortOrder: "desc",
      isLoading: false,
      isUploading: false,
      uploadProgress: 0,
      error: null,
      viewMode: "grid",
      selectedView: "assets",
    };

    this._isMounted = false;
  }

  componentDidMount() {
    this._isMounted = true;
    this.loadAssets();
  }

  componentWillUnmount() {
    this._isMounted = false;
  }

  safeSetState = (state, callback) => {
    if (this._isMounted) {
      this.setState(state, callback);
    }
  };

  loadAssets = async (options = {}) => {
    const { page, resetSelection = false } = options;
    const {
      currentPage,
      pageSize,
      searchQuery,
      filterType,
      sortBy,
      sortOrder,
      currentFolder,
    } = this.state;

    this.safeSetState({ isLoading: true, error: null });

    try {
      const response = await mediaLibraryService.getAssets({
        page: page || currentPage,
        limit: pageSize,
        search: searchQuery,
        type: filterType !== "all" ? filterType : undefined,
        sortBy,
        sortOrder,
        folderId: currentFolder?.id,
      });

      this.safeSetState({
        assets: response.data.assets || [],
        totalPages: response.data.totalPages || 1,
        totalAssets: response.data.total || 0,
        currentPage: response.data.currentPage || 1,
        isLoading: false,
        selectedAssets: resetSelection ? [] : this.state.selectedAssets,
      });
    } catch (error) {
      const errorInfo = handleError(error, { action: "loadAssets" });
      this.safeSetState({
        error: errorInfo.message,
        isLoading: false,
      });
    }
  };

  loadFolders = async () => {
    try {
      const response = await mediaLibraryService.getFolders();
      this.safeSetState({
        folders: response.data.folders || [],
      });
    } catch (error) {
      const errorInfo = handleError(error, { action: "loadFolders" });
      this.safeSetState({ error: errorInfo.message });
    }
  };

  uploadAsset = async (files, options = {}) => {
    const { folderId } = options;

    this.safeSetState({ isUploading: true, uploadProgress: 0, error: null });

    try {
      const uploadPromises = Array.from(files).map((file, index) => {
        return mediaLibraryService.uploadAsset(file, {
          folderId: folderId || this.state.currentFolder?.id,
          onProgress: (progress) => {
            const overallProgress = (index * 100 + progress) / files.length;
            this.safeSetState({ uploadProgress: Math.round(overallProgress) });
          },
        });
      });

      await Promise.all(uploadPromises);

      this.safeSetState({
        isUploading: false,
        uploadProgress: 100,
      });

      await this.loadAssets({ resetSelection: false });

      return { success: true };
    } catch (error) {
      const errorInfo = handleError(error, { action: "uploadAsset" });
      this.safeSetState({
        error: errorInfo.message,
        isUploading: false,
        uploadProgress: 0,
      });
      return { success: false, error: errorInfo.message };
    }
  };

  deleteAssets = async (assetIds) => {
    const idsToDelete = assetIds || this.state.selectedAssets.map((a) => a.id);

    if (!idsToDelete.length) return;

    this.safeSetState({ isLoading: true, error: null });

    try {
      await mediaLibraryService.deleteAssets(idsToDelete);

      this.safeSetState({
        assets: this.state.assets.filter((a) => !idsToDelete.includes(a.id)),
        selectedAssets: [],
        isLoading: false,
      });

      return { success: true };
    } catch (error) {
      const errorInfo = handleError(error, { action: "deleteAssets" });
      this.safeSetState({
        error: errorInfo.message,
        isLoading: false,
      });
      return { success: false, error: errorInfo.message };
    }
  };

  searchAssets = (query) => {
    this.safeSetState(
      {
        searchQuery: query,
        currentPage: 1,
      },
      () => {
        this.loadAssets({ page: 1, resetSelection: true });
      },
    );
  };

  applyFilters = (filters) => {
    this.safeSetState(
      {
        ...filters,
        currentPage: 1,
      },
      () => {
        this.loadAssets({ page: 1, resetSelection: true });
      },
    );
  };

  changePage = (page) => {
    if (page < 1 || page > this.state.totalPages) return;

    this.safeSetState({ currentPage: page }, () => {
      this.loadAssets({ page });
    });
  };

  toggleAssetSelection = (asset) => {
    const { selectedAssets } = this.state;
    const isSelected = selectedAssets.some((a) => a.id === asset.id);

    if (isSelected) {
      this.safeSetState({
        selectedAssets: selectedAssets.filter((a) => a.id !== asset.id),
      });
    } else {
      this.safeSetState({
        selectedAssets: [...selectedAssets, asset],
      });
    }
  };

  selectAllAssets = () => {
    this.safeSetState({
      selectedAssets: [...this.state.assets],
    });
  };

  clearSelection = () => {
    this.safeSetState({ selectedAssets: [] });
  };

  setViewMode = (mode) => {
    this.safeSetState({ viewMode: mode });
  };

  navigateToFolder = (folder) => {
    this.safeSetState(
      {
        currentFolder: folder,
        currentPage: 1,
        selectedAssets: [],
      },
      () => {
        this.loadAssets({ page: 1, resetSelection: true });
      },
    );
  };

  clearError = () => {
    this.safeSetState({ error: null });
  };

  render() {
    const value = {
      data: {
        assets: this.state.assets,
        folders: this.state.folders,
        selectedAssets: this.state.selectedAssets,
        currentFolder: this.state.currentFolder,
        totalAssets: this.state.totalAssets,
      },

      pagination: {
        currentPage: this.state.currentPage,
        totalPages: this.state.totalPages,
        pageSize: this.state.pageSize,
      },

      filters: {
        searchQuery: this.state.searchQuery,
        filterType: this.state.filterType,
        sortBy: this.state.sortBy,
        sortOrder: this.state.sortOrder,
      },

      ui: {
        isLoading: this.state.isLoading,
        isUploading: this.state.isUploading,
        uploadProgress: this.state.uploadProgress,
        error: this.state.error,
        viewMode: this.state.viewMode,
        selectedView: this.state.selectedView,
      },

      actions: {
        loadAssets: this.loadAssets,
        loadFolders: this.loadFolders,
        uploadAsset: this.uploadAsset,
        deleteAssets: this.deleteAssets,
        searchAssets: this.searchAssets,
        applyFilters: this.applyFilters,
        changePage: this.changePage,
        toggleAssetSelection: this.toggleAssetSelection,
        selectAllAssets: this.selectAllAssets,
        clearSelection: this.clearSelection,
        setViewMode: this.setViewMode,
        navigateToFolder: this.navigateToFolder,
        clearError: this.clearError,
      },
    };

    return (
      <MediaLibraryContext.Provider value={value}>
        {this.props.children}
      </MediaLibraryContext.Provider>
    );
  }
}

MediaLibraryProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export function withMediaLibrary(Component) {
  class WithMediaLibrary extends React.Component {
    render() {
      return (
        <MediaLibraryContext.Consumer>
          {(context) => {
            if (!context) {
              logError(
                "withMediaLibrary must be used within MediaLibraryProvider",
              );
              return null;
            }
            return <Component {...this.props} mediaLibrary={context} />;
          }}
        </MediaLibraryContext.Consumer>
      );
    }
  }

  WithMediaLibrary.displayName = `WithMediaLibrary(${Component.displayName || Component.name || "Component"})`;

  return WithMediaLibrary;
}
