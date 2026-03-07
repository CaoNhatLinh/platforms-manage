import React, { Component } from "react";

import { toast } from "react-hot-toast";
import { HiOutlineCheck, HiOutlineCog6Tooth } from "react-icons/hi2";

import { mediaLibraryService } from "../../../services/mediaLibraryService";
import { logError } from "../../../utils/logger";
import { cn } from "../../../utils/uiUtils";

import ManageTagsModal from "../modals/ManageTagsModal";

class TagsSidebar extends Component {
  constructor(props) {
    super(props);
    this.state = {
      showManageModal: false,
      localTags: [],
    };
    this._isMounted = false;
  }

  componentDidMount() {
    this._isMounted = true;
    this.fetchTags();
  }

  componentWillUnmount() {
    this._isMounted = false;
  }

  fetchTags = async () => {
    try {
      const res = await mediaLibraryService.getTags();
      if (this._isMounted && res && res.data) {
        this.setState({ localTags: res.data });
      }
    } catch (error) {
      logError("Fetch tags failed", error);
    }
  };

  handleUpdateTag = async (tagId, data) => {
    try {
      await mediaLibraryService.updateTag(tagId, data);
      toast.success("Tag updated");
      if (this._isMounted) {
        this.fetchTags();
      }
    } catch {
      toast.error("Failed to update tag");
    }
  };

  handleDeleteTag = async (tagId) => {
    try {
      await mediaLibraryService.deleteTag(tagId);
      toast.success("Tag deleted");
      if (this._isMounted) {
        this.fetchTags();
      }
    } catch {
      toast.error("Failed to delete tag");
    }
  };

  handleCreateTag = async (data) => {
    try {
      await mediaLibraryService.createTag(data.name, data.color);
      toast.success("Tag created");
      if (this._isMounted) {
        this.fetchTags();
      }
    } catch {
      toast.error("Failed to create tag");
    }
  };

  handleOpenManageModal = () => {
    this.setState({ showManageModal: true });
  };

  handleCloseManageModal = () => {
    this.setState({ showManageModal: false });
  };

  handleTagClick = (e) => {
    const tagId = e.currentTarget.dataset.tagId;
    const { onTagClick } = this.props;
    onTagClick?.(tagId);
  };

  render() {
    const { tags = [], selectedTags = [], onTagClick } = this.props;
    const displayTags =
      this.state.localTags.length > 0 ? this.state.localTags : tags;

    return (
      <div className="py-6">
        <div className="flex items-center justify-between px-2 mb-5">
          <span className="text-xs font-medium text-slate-500">Tags</span>
          <button
            onClick={this.handleOpenManageModal}
            className="p-1.5 bg-slate-50 text-slate-400 hover:text-black hover:bg-slate-100 transition-all border border-slate-100"
            title="Configure Taxonomy"
          >
            <HiOutlineCog6Tooth className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="px-1">
          <div className="flex flex-wrap gap-2">
            {displayTags.length > 0 ? (
              displayTags.map((tag, idx) => {
                const tagName = typeof tag === "string" ? tag : tag.name;
                const tagColor =
                  typeof tag === "object" ? tag.color : undefined;
                const tagId = typeof tag === "object" ? tag.id : idx;

                const isSelected = selectedTags.includes(tagId);

                return (
                  <button
                    key={tagId}
                    data-tag-id={tagId}
                    onClick={this.handleTagClick}
                    className={cn(
                      "group flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium transition-all border rounded-full",
                      isSelected
                        ? "bg-black text-white border-black"
                        : "bg-white text-slate-400 border-slate-100 hover:border-black hover:text-black",
                    )}
                    style={
                      !isSelected && tagColor
                        ? { borderLeft: `3px solid ${tagColor} ` }
                        : {}
                    }
                  >
                    {isSelected ? (
                      <HiOutlineCheck className="w-3 h-3 text-white" />
                    ) : (
                      <div
                        className="w-1.5 h-1.5 rounded-full shrink-0 group-hover:scale-125 transition-transform"
                        style={{ backgroundColor: tagColor || "#e2e8f0" }}
                      />
                    )}
                    {tagName}
                  </button>
                );
              })
            ) : (
              <div className="py-6 text-center border-t border-b border-slate-50 w-full px-2">
                <span className="text-xs font-medium text-slate-300 italic">
                  No tags selected
                </span>
              </div>
            )}
          </div>
        </div>

        {this.state.showManageModal && (
          <ManageTagsModal
            tags={this.state.localTags}
            onClose={this.handleCloseManageModal}
            onUpdateTag={this.handleUpdateTag}
            onDeleteTag={this.handleDeleteTag}
            onCreateTag={this.handleCreateTag}
          />
        )}
      </div>
    );
  }
}
export default TagsSidebar;
