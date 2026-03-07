import React, { Component } from "react";
import { createPortal } from "react-dom";

import { toast } from "react-hot-toast";
import {
  HiOutlineCheck,
  HiOutlinePencil,
  HiOutlinePlus,
  HiOutlineTag,
  HiOutlineTrash,
  HiOutlineXMark,
} from "react-icons/hi2";

import ConfirmationModal from "../../shared/modals/ConfirmModal";
import { TAG_DEFAULTS } from "../../../constants/library";
import { logError } from "../../../utils/logger";
import { mediaLibraryService } from "../../../services/mediaLibraryService";

class TagManagementModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      tags: [], // Local state for tags
      isLoading: false,
      editingTagId: null,
      editName: "",
      editColor: "",
      tagToDelete: null,
      showConfirmModal: false,
      newName: "",
      newColor: TAG_DEFAULTS?.DEFAULT_COLOR || "#000000",
    };
  }

  componentDidMount() {
    this.loadTags();
  }

  componentDidUpdate(prevProps) {
    if (this.props.isOpen && !prevProps.isOpen) {
      this.loadTags();
    }
  }

  loadTags = async () => {
    this.setState({ isLoading: true });
    try {
      const result = await mediaLibraryService.getTags();
      if (result && result.success) {
        this.setState({ tags: result.data || [] });
      }
    } catch (error) {
      logError("Error loading tags", error);
      toast.error("Failed to load tags");
    } finally {
      this.setState({ isLoading: false });
    }
  };

  startEdit = (tag) => {
    this.setState({
      editingTagId: tag.id,
      editName: tag.name,
      editColor: tag.color || TAG_DEFAULTS?.DEFAULT_COLOR || "#000000",
    });
  };

  cancelEdit = () => {
    this.setState({ editingTagId: null, editName: "", editColor: "" });
  };

  saveEdit = async () => {
    const { editingTagId, editName, editColor } = this.state;
    if (!editName.trim()) return;

    try {
      const result = await mediaLibraryService.updateTag(
        editingTagId,
        editName.trim(),
        editColor,
      );
      if (result && result.success) {
        toast.success("Tag updated");
        this.cancelEdit();
        this.loadTags();
        this.props.onTagChange?.();
      }
    } catch (error) {
      logError("Update failed", error);
      toast.error("Failed to update tag");
    }
  };

  handleDeleteClick = (tag) => {
    this.setState({
      tagToDelete: tag,
      showConfirmModal: true,
    });
  };

  confirmDelete = async () => {
    const { tagToDelete } = this.state;
    if (tagToDelete) {
      try {
        const result = await mediaLibraryService.deleteTag(tagToDelete.id);
        if (result && result.success) {
          toast.success("Tag deleted");
          this.loadTags();
          this.props.onTagChange?.();
        }
      } catch (error) {
        logError("Delete failed", error);
        toast.error("Failed to delete tag");
      } finally {
        this.setState({ showConfirmModal: false, tagToDelete: null });
      }
    }
  };

  cancelDelete = () => {
    this.setState({ showConfirmModal: false, tagToDelete: null });
  };

  handleNewColorChange = (e) => {
    this.setState({ newColor: e.target.value });
  };

  handleNewNameChange = (e) => {
    this.setState({ newName: e.target.value });
  };

  handleNewNameKeyDown = (e) => {
    if (e.key === "Enter") this.createTag();
  };

  handleEditColorChange = (e) => {
    this.setState({ editColor: e.target.value });
  };

  handleEditNameChange = (e) => {
    this.setState({ editName: e.target.value });
  };

  handleEditNameKeyDown = (e) => {
    if (e.key === "Enter") this.saveEdit();
  };

  handleStartEditClick = (e) => {
    const tagId = e.currentTarget.dataset.tagId;
    const { tags } = this.state;
    const tag = tags.find((t) => t.id === tagId);
    if (tag) this.startEdit(tag);
  };

  handleDeleteTagClick = (e) => {
    const tagId = e.currentTarget.dataset.tagId;
    const { tags } = this.state;
    const tag = tags.find((t) => t.id === tagId);
    if (tag) this.handleDeleteClick(tag);
  };

  createTag = async () => {
    const { newName, newColor } = this.state;
    if (!newName.trim()) return;

    try {
      const result = await mediaLibraryService.createTag(
        newName.trim(),
        newColor,
      );
      if (result && result.success) {
        toast.success("Tag created");
        this.setState({
          newName: "",
          newColor: TAG_DEFAULTS?.DEFAULT_COLOR || "#000000",
        });
        this.loadTags();
        this.props.onTagChange?.();
      }
    } catch (error) {
      logError("Create failed", error);
      toast.error("Failed to create tag");
    }
  };

  render() {
    const { isOpen, onClose } = this.props;
    const {
      tags,
      editingTagId,
      editName,
      editColor,
      newName,
      newColor,
      isLoading,
    } = this.state;

    if (!isOpen) return null;

    return createPortal(
      <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 backdrop-blur-sm transition-all duration-300">
        <div className="bg-white shadow-2xl w-[400px] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200 rounded-lg ring-1 ring-black/5">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-white z-10">
            <span className="text-sm font-semibold text-slate-900">
              Tag Manager
            </span>
            <button
              onClick={onClose}
              className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-black hover:bg-slate-50 transition-all rounded-lg"
            >
              <HiOutlineXMark className="w-4 h-4" />
            </button>
          </div>

          <div className="px-5 py-4 bg-slate-50/50 border-b border-slate-100">
            <div className="flex items-center gap-3 bg-white px-3 py-2 border border-slate-200 hover:border-slate-300 focus-within:border-black transition-colors rounded-lg shadow-sm group">
              <div className="relative shrink-0 w-4 h-4 rounded-full overflow-hidden ring-1 ring-black/10 group-focus-within:ring-black">
                <input
                  type="color"
                  value={newColor}
                  onChange={this.handleNewColorChange}
                  className="absolute inset-0 opacity-0 w-[200%] h-[200%] -top-1/2 -left-1/2 cursor-pointer"
                  title="Pick Color"
                />
                <div
                  className="w-full h-full pointer-events-none"
                  style={{ backgroundColor: newColor }}
                />
              </div>

              <input
                type="text"
                value={newName}
                onChange={this.handleNewNameChange}
                onKeyDown={this.handleNewNameKeyDown}
                placeholder="TYPE NEW TAG NAME..."
                className="flex-1 bg-transparent border-none outline-none text-sm font-medium text-black placeholder:text-slate-300 h-full"
              />

              <button
                onClick={this.createTag}
                disabled={!newName.trim()}
                className="shrink-0 p-1.5 bg-black hover:bg-slate-800 disabled:bg-slate-200 disabled:cursor-not-allowed text-white transition-all rounded-lg flex items-center justify-center"
                title="Add Tag"
              >
                <HiOutlinePlus className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[50vh] bg-white px-2 py-2 custom-scrollbar">
            {tags.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center opacity-40">
                <HiOutlineTag className="w-8 h-8 text-slate-300 mb-2" />
                <span className="text-xs font-medium text-slate-400">
                  {isLoading ? "Loading Tags..." : "No Tags Available"}
                </span>
              </div>
            ) : (
              <div className="space-y-0.5">
                {tags.map((tag) => {
                  const isEditing = editingTagId === tag.id;
                  const tagColor = tag.color || "#000000";

                  if (isEditing) {
                    return (
                      <div
                        key={tag.id}
                        className="flex items-center gap-3 px-3 py-2 bg-slate-50 rounded-lg border border-slate-200 ring-1 ring-black/5 animate-in fade-in duration-100"
                      >
                        <div className="relative shrink-0 w-3 h-3 rounded-full overflow-hidden ring-1 ring-black/10">
                          <input
                            type="color"
                            value={editColor}
                            onChange={this.handleEditColorChange}
                            className="absolute inset-0 opacity-0 w-[200%] h-[200%] -top-1/2 -left-1/2 cursor-pointer"
                          />
                          <div
                            className="w-full h-full pointer-events-none"
                            style={{ backgroundColor: editColor }}
                          />
                        </div>

                        <input
                          type="text"
                          value={editName}
                          onChange={this.handleEditNameChange}
                          onKeyDown={this.handleEditNameKeyDown}
                          className="flex-1 bg-transparent border-none outline-none text-sm font-medium text-black p-0 focus:ring-0"
                          autoFocus
                        />

                        <div className="flex items-center gap-1">
                          <button
                            onClick={this.saveEdit}
                            className="w-6 h-6 flex items-center justify-center bg-black hover:bg-slate-800 text-white rounded-lg transition-all"
                            title="Save"
                          >
                            <HiOutlineCheck className="w-3 h-3" />
                          </button>
                          <button
                            onClick={this.cancelEdit}
                            className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-black hover:bg-slate-200 rounded-lg transition-all"
                            title="Cancel"
                          >
                            <HiOutlineXMark className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={tag.id}
                      className="group flex items-center justify-between px-3 py-2.5 hover:bg-slate-50 rounded-lg transition-all cursor-default border border-transparent hover:border-slate-100"
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div
                          className="w-2 h-2 rounded-full shrink-0 ring-1 ring-black/5"
                          style={{ backgroundColor: tagColor }}
                        />
                        <span className="text-sm font-medium text-slate-700 group-hover:text-black truncate">
                          {tag.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 pl-2 bg-white/0 group-hover:bg-slate-50 transition-colors">
                        <span className="text-[8px] font-mono text-slate-300 w-6 text-right group-hover:hidden md:group-hover:block transition-all">
                          {tag.usageCount || 0}
                        </span>
                        <div className="flex items-center opacity-0 group-hover:opacity-100 scale-95 group-hover:scale-100 transition-all duration-200">
                          <button
                            data-tag-id={tag.id}
                            onClick={this.handleStartEditClick}
                            className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-black hover:bg-white border border-transparent hover:border-slate-200 rounded-lg transition-all"
                            title="Edit"
                          >
                            <HiOutlinePencil className="w-3 h-3" />
                          </button>
                          <button
                            data-tag-id={tag.id}
                            onClick={this.handleDeleteTagClick}
                            className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 rounded-lg transition-all ml-1"
                            title="Delete"
                          >
                            <HiOutlineTrash className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <ConfirmationModal
          isOpen={this.state.showConfirmModal}
          onClose={this.cancelDelete}
          onConfirm={this.confirmDelete}
          title="DELETE TAG"
          message={`Permanently remove "${this.state.tagToDelete?.name}"?`}
          confirmText="DELETE"
          variant="danger"
        />
      </div>,
      document.body,
    );
  }
}

export default TagManagementModal;
