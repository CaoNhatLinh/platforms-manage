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

import { Button, ColorPicker, ConfirmationModal, Skeleton } from "../../shared/ui";
import captionTemplateService from "../../../services/captionTemplateService";
import { logError } from "../../../utils/logger";

const DEFAULT_CATEGORY_COLOR = "#000000";
const SKELETON_COUNT = 6;

class CategoryManagementModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      categories: [],
      isLoading: true,
      editingCategory: null,
      isCreateModalOpen: false,
      newCategoryName: "",
      newCategoryDescription: "",
      newCategoryColor: DEFAULT_CATEGORY_COLOR,
      deleteConfirmation: null,
    };
  }

  componentDidUpdate(prevProps) {
    if (this.props.isOpen && !prevProps.isOpen) {
      this.loadCategories();
    }
  }

  loadCategories = async () => {
    this.setState({ isLoading: true });
    try {
      const response = await captionTemplateService.getCategoriesWithDetails();
      if (response.success) {
        this.setState({
          categories: response.data || [],
          isLoading: false,
        });
      } else {
        this.setState({ isLoading: false });
      }
    } catch (error) {
      logError("Failed to load categories", error);
      this.setState({ isLoading: false });
    }
  };

  handleCreateCategory = async () => {
    const { newCategoryName, newCategoryDescription, newCategoryColor } =
      this.state;
    if (!newCategoryName.trim()) {
      toast.error("Category name is required");
      return;
    }

    try {
      const result = await captionTemplateService.createCategory({
        name: newCategoryName,
        description: newCategoryDescription,
        color: newCategoryColor,
      });

      if (result.success) {
        toast.success("Category created");
        this.setState({
          isCreateModalOpen: false,
          newCategoryName: "",
          newCategoryDescription: "",
          newCategoryColor: DEFAULT_CATEGORY_COLOR,
        });
        this.loadCategories();
        this.props.onCategoryChange?.();
      }
    } catch {
      toast.error("Failed to create category");
    }
  };

  startEditing = (category) => {
    this.setState({
      editingCategory: {
        ...category,
        editName: category.name,
        editDescription: category.description || "",
        editColor: category.color || DEFAULT_CATEGORY_COLOR,
      },
    });
  };

  updateEditingField = (field, value) => {
    this.setState({
      editingCategory: {
        ...this.state.editingCategory,
        [field]: value,
      },
    });
  };

  cancelEditing = () => {
    this.setState({ editingCategory: null });
  };

  saveEditing = async () => {
    const { editingCategory } = this.state;
    if (!editingCategory.editName.trim()) {
      toast.error("Category name is required");
      return;
    }

    try {
      const result = await captionTemplateService.updateCategory(
        editingCategory.id,
        {
          name: editingCategory.editName,
          description: editingCategory.editDescription,
          color: editingCategory.editColor,
        },
      );

      if (result.success) {
        toast.success("Category updated");
        this.setState({ editingCategory: null });
        this.loadCategories();
        this.props.onCategoryChange?.();
      }
    } catch {
      toast.error("Failed to update category");
    }
  };

  handleDeleteCategory = async (categoryId) => {
    try {
      const result = await captionTemplateService.deleteCategory(categoryId);
      if (result.success) {
        toast.success("Category deleted");
        this.setState({ deleteConfirmation: null });
        this.loadCategories();
        this.props.onCategoryChange?.();
      }
    } catch {
      toast.error("Failed to delete category");
    }
  };

  handleEditColorChange = (color) => {
    this.updateEditingField("editColor", color);
  };

  handleEditNameChange = (e) => {
    this.updateEditingField("editName", e.target.value);
  };

  handleEditDescriptionChange = (e) => {
    this.updateEditingField("editDescription", e.target.value);
  };

  handleStartEditingByData = (e) => {
    const categoryId = e.currentTarget.dataset.categoryId;
    const category = this.state.categories.find((c) => c.id === categoryId);
    if (category) this.startEditing(category);
  };

  handleSetDeleteConfirmation = (e) => {
    const categoryId = e.currentTarget.dataset.categoryId;
    const category = this.state.categories.find((c) => c.id === categoryId);
    if (category) this.setState({ deleteConfirmation: category });
  };

  handleOpenCreateModal = () => {
    this.setState({ isCreateModalOpen: true });
  };

  handleCloseCreateModal = () => {
    this.setState({ isCreateModalOpen: false });
  };

  handleNewCategoryNameChange = (e) => {
    this.setState({ newCategoryName: e.target.value });
  };

  handleNewCategoryDescriptionChange = (e) => {
    this.setState({ newCategoryDescription: e.target.value });
  };

  handleNewCategoryColorChange = (color) => {
    this.setState({ newCategoryColor: color });
  };

  handleConfirmDelete = () => {
    this.handleDeleteCategory(this.state.deleteConfirmation.id);
  };

  handleCancelDelete = () => {
    this.setState({ deleteConfirmation: null });
  };

  render() {
    const { isOpen, onClose } = this.props;
    const {
      categories,
      isLoading,
      editingCategory,
      isCreateModalOpen,
      newCategoryName,
      newCategoryDescription,
      newCategoryColor,
      deleteConfirmation,
    } = this.state;

    if (!isOpen) return null;

    return createPortal(
      <>
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[1000] animate-in fade-in duration-300">
          <div className="bg-white rounded-xl shadow-lg max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden border border-slate-200 flex flex-col animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between px-8 py-6 border-b border-slate-200">
              <div>
                <h2 className="text-base font-semibold text-slate-800">
                  Manage Categories
                </h2>
                <p className="text-xs font-medium text-slate-400 mt-1">
                  Organize your templates
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-1 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <HiOutlineXMark className="w-5 h-5 text-slate-400 hover:text-black" />
              </button>
            </div>

            <div className="p-8 overflow-y-auto flex-1 custom-scrollbar">
              {isLoading ? (
                <div className="space-y-3 py-4">
                  {[...Array(SKELETON_COUNT)].map((_, i) => (
                    <Skeleton key={i} className="h-8 w-full rounded-lg" />
                  ))}
                </div>
              ) : (
                <>
                  <div className="space-y-4 mb-8">
                    {categories.length === 0 ? (
                      <div className="text-slate-400 text-center py-20 bg-slate-50 border border-dashed border-slate-200">
                        <HiOutlineTag className="w-16 h-16 mx-auto mb-4 opacity-10" />
                        <p className="font-medium text-xs">No categories yet</p>
                      </div>
                    ) : (
                      categories.map((category) => (
                        <div
                          key={category.id}
                          className="group flex items-center justify-between p-5 bg-white border border-slate-100 hover:border-slate-400 transition-all duration-300"
                        >
                          {editingCategory &&
                          editingCategory.id === category.id ? (
                            <div className="flex-1 mr-6 space-y-4 animate-in fade-in slide-in-from-top-2">
                              <div className="flex gap-4">
                                <ColorPicker
                                  value={editingCategory.editColor}
                                  onChange={this.handleEditColorChange}
                                />
                                <input
                                  type="text"
                                  value={editingCategory.editName}
                                  onChange={this.handleEditNameChange}
                                  className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:border-slate-400 outline-none transition-all font-semibold text-slate-800 text-sm"
                                  placeholder="Category name"
                                />
                              </div>
                              <input
                                type="text"
                                value={editingCategory.editDescription}
                                onChange={this.handleEditDescriptionChange}
                                className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg focus:border-slate-400 outline-none transition-all text-xs font-medium text-slate-500"
                                placeholder="Short description (optional)"
                              />
                            </div>
                          ) : (
                            <div className="flex items-center space-x-6 flex-1">
                              <div
                                className="w-1.5 h-10 flex-shrink-0"
                                style={{
                                  backgroundColor: category.color || DEFAULT_CATEGORY_COLOR,
                                }}
                              />
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-slate-800 text-sm">
                                  {category.name}
                                </p>
                                {category.description && (
                                  <p className="text-xs font-medium text-slate-400 mt-0.5">
                                    {category.description}
                                  </p>
                                )}
                              </div>
                            </div>
                          )}

                          <div className="flex items-center gap-1">
                            {editingCategory &&
                            editingCategory.id === category.id ? (
                              <>
                                <button
                                  onClick={this.saveEditing}
                                  className="w-10 h-10 flex items-center justify-center bg-slate-900 text-white rounded-md transition-all hover:scale-105"
                                >
                                  <HiOutlineCheck className="w-5 h-5" />
                                </button>
                                <button
                                  onClick={this.cancelEditing}
                                  className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-50 transition-all"
                                >
                                  <HiOutlineXMark className="w-5 h-5" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  data-category-id={category.id}
                                  onClick={this.handleStartEditingByData}
                                  className="w-10 h-10 flex items-center justify-center text-slate-300 hover:text-slate-700 hover:bg-slate-50 transition-all opacity-0 group-hover:opacity-100"
                                >
                                  <HiOutlinePencil className="w-4 h-4" />
                                </button>
                                <button
                                  data-category-id={category.id}
                                  onClick={this.handleSetDeleteConfirmation}
                                  className="w-10 h-10 flex items-center justify-center text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-all opacity-0 group-hover:opacity-100"
                                >
                                  <HiOutlineTrash className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <button
                    onClick={this.handleOpenCreateModal}
                    className="w-full flex items-center justify-center py-6 border border-dashed border-slate-200 text-slate-400 hover:border-slate-400 hover:text-slate-700 hover:bg-slate-50 transition-all font-medium text-sm group"
                  >
                    <HiOutlinePlus className="w-4 h-4 mr-3 group-hover:scale-125 transition-transform" />
                    Create New Category
                  </button>
                </>
              )}
            </div>

            <div className="px-8 py-6 border-t border-slate-200 flex justify-end">
              <Button
                variant="primary"
                onClick={onClose}
                className="bg-slate-900 text-white px-10 py-2.5 rounded-md font-medium text-sm hover:bg-slate-800 transition-all shadow-sm"
              >
                Close Manager
              </Button>
            </div>
          </div>
        </div>

        {isCreateModalOpen && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[1001] animate-in fade-in duration-300">
            <div className="bg-white rounded-xl shadow-lg max-w-md w-full mx-4 overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-300">
              <div className="px-8 py-5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-800">
                  New Category
                </h3>
                <button
                  onClick={this.handleCloseCreateModal}
                  className="p-1 text-slate-400 hover:text-black transition-all"
                >
                  <HiOutlineXMark className="w-5 h-5" />
                </button>
              </div>

              <div className="p-8 space-y-6">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-500">
                    Category Name *
                  </label>
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={this.handleNewCategoryNameChange}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:border-slate-400 outline-none transition-all font-medium text-sm"
                    placeholder="E.g. Promotions"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-500">
                    Description
                  </label>
                  <textarea
                    value={newCategoryDescription}
                    onChange={this.handleNewCategoryDescriptionChange}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:border-slate-400 outline-none transition-all text-xs font-medium min-h-[80px] resize-none"
                    placeholder="What is this category for?"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-500 block">
                    Identity Color
                  </label>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                    <ColorPicker
                      value={newCategoryColor}
                      onChange={this.handleNewCategoryColorChange}
                    />
                  </div>
                </div>
              </div>

              <div className="px-8 py-6 border-t border-slate-100 flex gap-3">
                <Button
                  variant="ghost"
                  onClick={this.handleCloseCreateModal}
                  className="flex-1 rounded-md font-medium text-sm text-slate-400"
                >
                  Cancel
                </Button>
                <Button
                  onClick={this.handleCreateCategory}
                  className="flex-[2] rounded-md bg-slate-900 text-white font-medium text-sm py-3 shadow-sm hover:bg-slate-800 transition-all"
                >
                  Create Category
                </Button>
              </div>
            </div>
          </div>
        )}

        {deleteConfirmation && (
          <ConfirmationModal
            isOpen={true}
            title="Delete Category"
            message={`Are you sure you want to delete "${deleteConfirmation.name}"? Templates in this category will become uncategorized.`}
            confirmText="Delete"
            cancelText="Cancel"
            onConfirm={this.handleConfirmDelete}
            onCancel={this.handleCancelDelete}
            variant="danger"
          />
        )}
      </>,
      document.body,
    );
  }
}

export default CategoryManagementModal;
