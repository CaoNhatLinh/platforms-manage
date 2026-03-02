import React, { Component } from "react";
import {
  HiDocumentText,
  HiPlus,
  HiTrash,
  HiCheck,
  HiOutlineBookmark,
  HiXMark,
  HiMagnifyingGlass,
  HiTag,
  HiStar,
  HiOutlineStar,
  HiPencil,
  HiDocumentDuplicate,
  HiEye,
  HiChartBar,
  HiEllipsisHorizontal,
  HiChevronDown,
} from "react-icons/hi2";
import { toast } from "react-hot-toast";
import { captionTemplateService } from "@/shared/services";
import { cn } from "@/shared/utils/uiUtils";
import { logError, logInfo } from "@/shared/utils/logger";
import { formatDate } from "@/shared/utils/dateUtils";
import ConfirmationModal from "@/shared/components/ui/ConfirmationModal";

/**
 * CaptionTemplateManager - Manage caption templates (Modal Version)
 *
 * Props:
 * - platform: string - Current platform (facebook, instagram, tiktok) to filter templates
 * - onSelect: function(template: object) - Callback when selecting a template
 * - onClose: function - Callback when closing popup
 */
class CaptionTemplateManager extends Component {
  constructor(props) {
    super(props);
    this.state = {
      templates: [],
      categories: [],
      tags: [],
      newTemplateName: "",
      newTemplateContent: "",
      newTemplateCategory: "",
      newTemplateTags: [],
      searchTerm: "",
      showAddForm: false,
      loading: true,
      saving: false,
      selectedCategory: "",
      selectedTags: [],
      // New states for enhanced features
      editingTemplate: null,
      duplicatingTemplate: null,
      previewTemplate: null,
      showStatistics: false,
      sortBy: "usageCount",
      sortDir: "desc",
      viewMode: "grid", // 'grid' or 'list'
      contextMenu: { show: false, x: 0, y: 0, type: null, item: null },
      // Modal states
      confirmModal: {
        isOpen: false,
        title: "",
        message: "",
        onConfirm: null,
        type: "danger",
      },
      categoryModal: { isOpen: false, id: null, name: "" },
    };
  }

  componentDidMount() {
    this.fetchTemplates();
    this.fetchCategories();
    this.fetchTags();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.platform !== this.props.platform) {
      this.fetchTemplates();
    }
  }

  fetchTemplates = async () => {
    try {
      this.setState({ loading: true });
      const response = await captionTemplateService.getTemplates({
        platform: this.props.platform,
        includeUsage: true,
      });
      if (response.success) {
        const templates = Array.isArray(response.data) ? response.data : [];

        // Extract unique categories from templates to ensure they appear even if meta fetch fails
        const categoriesFromTemplates = new Set(this.state.categories);
        templates.forEach((t) => {
          if (t.category) categoriesFromTemplates.add(t.category);
        });

        this.setState({
          templates,
          loading: false,
          categories: Array.from(categoriesFromTemplates).sort(),
        });
      } else {
        logError("Failed to load templates", response.message);
        toast.error("Failed to load caption templates");
        this.setState({ templates: [], loading: false });
      }
    } catch (error) {
      logError("Failed to load templates", error);
      toast.error("Failed to load caption templates");
      this.setState({ loading: false });
    }
  };

  fetchCategories = async () => {
    try {
      // Try fetching with details first (if API supports it) to get IDs
      let response = await captionTemplateService.getCategoriesWithDetails();
      if (response.success && response.data) {
        this.setState({ categories: response.data });
      } else {
        // Fallback to simple names
        response = await captionTemplateService.getCategories();
        if (response.success && response.data) {
          this.setState({ categories: response.data });
        }
      }
    } catch (error) {
      logError("Failed to load categories", error);
      // Fallback
      try {
        const response = await captionTemplateService.getCategories();
        if (response.success && response.data) {
          this.setState({ categories: response.data });
        }
      } catch {
        this.setState({ categories: [] });
      }
    }
  };

  fetchTags = async () => {
    try {
      const response = await captionTemplateService.getTags();
      if (response.success) {
        this.setState({
          tags: Array.isArray(response.data) ? response.data : [],
        });
      } else {
        logError("Failed to load tags", response.message);
        this.setState({ tags: [] });
      }
    } catch (error) {
      logError("Failed to load tags", error);
      this.setState({ tags: [] });
    }
  };

  handleCreateCategory = async () => {
    const { newCategoryNameInput } = this.state;
    if (!newCategoryNameInput || !newCategoryNameInput.trim()) return;

    try {
      const res = await captionTemplateService.createCategory({
        name: newCategoryNameInput,
      });
      if (res.success) {
        toast.success("Category created");
        this.setState({ isCreatingCategory: false, newCategoryNameInput: "" });
        this.fetchCategories();
      } else {
        toast.error(res.message || "Failed to create category");
      }
    } catch (error) {
      logError("Error", error);
      toast.error("Failed to create category");
    }
  };

  handleSaveCategoryEdit = async () => {
    const { categoryModal } = this.state;
    if (!categoryModal.id || !categoryModal.name.trim()) return;

    try {
      this.setState({ saving: true });
      const res = await captionTemplateService.updateCategory(
        categoryModal.id,
        { name: categoryModal.name },
      );
      if (res.success) {
        toast.success("Category updated");
        this.setState({
          categoryModal: { isOpen: false, id: null, name: "" },
          saving: false,
        });
        this.fetchCategories();
      } else {
        toast.error(res.message || "Failed to update category");
        this.setState({ saving: false });
      }
    } catch (error) {
      logError("Error", error);
      toast.error("Failed to update category");
      this.setState({ saving: false });
    }
  };

  handleDeleteCategory = (id) => {
    this.setState({
      confirmModal: {
        isOpen: true,
        title: "Delete Category?",
        message:
          "This will remove the category. Templates in this category will become uncategorized.",
        type: "danger",
        onConfirm: async () => {
          try {
            const res = await captionTemplateService.deleteCategory(id);
            if (res.success) {
              toast.success("Category deleted");
              if (
                this.state.selectedCategory === id ||
                this.state.selectedCategory?.id === id
              ) {
                this.setState({ selectedCategory: "" });
              }
              this.fetchCategories();
            } else {
              toast.error(res.message || "Failed to delete category");
            }
          } catch (error) {
            logError("Error", error);
            toast.error("Failed to delete category");
          }
        },
      },
    });
  };

  handleContextMenu = (e, type, item) => {
    e.preventDefault();
    e.stopPropagation();
    this.setState({
      contextMenu: {
        show: true,
        x: e.pageX,
        y: e.pageY,
        type,
        item,
      },
    });

    // Add global click listener to close menu
    document.addEventListener("click", this.closeContextMenu);
  };

  closeContextMenu = () => {
    this.setState({
      contextMenu: { show: false, x: 0, y: 0, type: null, item: null },
    });
    document.removeEventListener("click", this.closeContextMenu);
  };

  handleEditFromContext = () => {
    const { type, item } = this.state.contextMenu;
    if (type === "template") {
      this.handleEditTemplate(item);
    } else if (type === "category") {
      const id = typeof item === "object" ? item.id : item;
      const name = typeof item === "object" ? item.name : item;
      this.setState({
        categoryModal: { isOpen: true, id, name },
      });
    }
  };

  handleDeleteFromContext = () => {
    const { type, item } = this.state.contextMenu;
    if (type === "template") {
      this.handleDeleteTemplate(item.id, { stopPropagation: () => {} });
    } else if (type === "category") {
      const id = typeof item === "object" ? item.id : item;
      this.handleDeleteCategory(id);
    }
  };

  handleAddTemplate = async () => {
    const {
      newTemplateName,
      newTemplateContent,
      newTemplateCategory,
      newTemplateTags,
    } = this.state;
    if (!newTemplateName.trim() || !newTemplateContent.trim()) {
      toast.error("Please enter name and content");
      return;
    }

    try {
      this.setState({ saving: true });
      const response = await captionTemplateService.createTemplate({
        name: newTemplateName.trim(),
        content: newTemplateContent.trim(),
        category: newTemplateCategory || null,
        tags: newTemplateTags,
        platform: this.props.platform || null,
      });
      if (response.success) {
        toast.success("Caption template saved!");
        this.setState({
          newTemplateName: "",
          newTemplateContent: "",
          newTemplateCategory: "",
          newTemplateTags: [],
          showAddForm: false,
          saving: false,
        });
        this.fetchTemplates();
      } else {
        toast.error("Failed to save caption template");
        this.setState({ saving: false });
      }
    } catch (error) {
      logError("Failed to save", error);
      toast.error("Failed to save caption template");
      this.setState({ saving: false });
    }
  };

  handleDeleteTemplate = (id, e) => {
    if (e) e.stopPropagation();

    this.setState({
      confirmModal: {
        isOpen: true,
        title: "Delete Template?",
        message:
          "This action cannot be undone. This template will be permanently removed from your library.",
        type: "danger",
        onConfirm: async () => {
          try {
            const response = await captionTemplateService.delete(id);
            if (response.success) {
              toast.success("Caption template deleted");
              this.fetchTemplates();
            } else {
              toast.error("Failed to delete");
            }
          } catch (error) {
            logError("Failed to delete", error);
            toast.error("Failed to delete");
          }
        },
      },
    });
  };

  handleToggleFavorite = async (template, e) => {
    e.stopPropagation();
    try {
      const response = await captionTemplateService.toggleFavorite(template.id);
      if (response.success) {
        this.fetchTemplates();
      } else {
        toast.error("Failed to update favorite");
      }
    } catch (error) {
      logError("Failed to toggle favorite", error);
      toast.error("Failed to update favorite");
    }
  };

  handleSelectTemplate = (template) => {
    // Record usage when template is selected
    this.recordTemplateUsage(template.id);
    this.props.onSelect(template);
    if (this.props.onClose) this.props.onClose();
  };

  recordTemplateUsage = async (templateId) => {
    try {
      await captionTemplateService.recordUsage(templateId);
    } catch (error) {
      // Silently fail for usage recording
      logInfo("Failed to record template usage", error);
    }
  };

  handleEditTemplate = async (template) => {
    try {
      const response = await captionTemplateService.getTemplate(template.id);
      if (response.success) {
        const fullTemplate = response.data;
        this.setState({
          editingTemplate: fullTemplate,
          newTemplateName: fullTemplate.name || "",
          newTemplateContent: fullTemplate.content || "",
          newTemplateCategory: fullTemplate.category || "",
          newTemplateTags: fullTemplate.tags || [],
          showAddForm: true,
        });
      } else {
        toast.error("Failed to load template for editing");
      }
    } catch (error) {
      logError("Failed to load template", error);
      toast.error("Failed to load template for editing");
    }
  };

  handleUpdateTemplate = async () => {
    const {
      editingTemplate,
      newTemplateName,
      newTemplateContent,
      newTemplateCategory,
      newTemplateTags,
    } = this.state;
    if (!newTemplateName.trim() || !newTemplateContent.trim()) {
      toast.error("Please enter name and content");
      return;
    }

    try {
      this.setState({ saving: true });
      const response = await captionTemplateService.updateTemplate(
        editingTemplate.id,
        {
          name: newTemplateName.trim(),
          content: newTemplateContent.trim(),
          category: newTemplateCategory || null,
          tags: newTemplateTags,
        },
      );
      if (response.success) {
        toast.success("Caption template updated!");
        this.setState({
          editingTemplate: null,
          newTemplateName: "",
          newTemplateContent: "",
          newTemplateCategory: "",
          newTemplateTags: [],
          showAddForm: false,
          saving: false,
        });
        this.fetchTemplates();
      } else {
        toast.error("Failed to update caption template");
        this.setState({ saving: false });
      }
    } catch (error) {
      logError("Failed to update", error);
      toast.error("Failed to update caption template");
      this.setState({ saving: false });
    }
  };

  handleDuplicateTemplate = async (template) => {
    try {
      this.setState({ duplicatingTemplate: template.id });
      const response = await captionTemplateService.duplicateTemplate(
        template.id,
      );
      if (response.success) {
        toast.success("Template duplicated successfully!");
        this.fetchTemplates();
      } else {
        toast.error("Failed to duplicate template");
      }
    } catch (error) {
      logError("Failed to duplicate", error);
      toast.error("Failed to duplicate template");
    } finally {
      this.setState({ duplicatingTemplate: null });
    }
  };

  handlePreviewTemplate = (template) => {
    this.setState({ previewTemplate: template });
  };

  handleClosePreview = () => {
    this.setState({ previewTemplate: null });
  };

  handleSortChange = (sortBy) => {
    const { sortBy: currentSortBy, sortDir } = this.state;
    const newSortDir =
      sortBy === currentSortBy && sortDir === "desc" ? "asc" : "desc";
    this.setState({ sortBy, sortDir: newSortDir });
  };

  handleViewModeChange = (viewMode) => {
    this.setState({ viewMode });
  };

  handleTagToggle = (tagId) => {
    const { newTemplateTags } = this.state;
    const isSelected = newTemplateTags.includes(tagId);
    if (isSelected) {
      this.setState({
        newTemplateTags: newTemplateTags.filter((id) => id !== tagId),
      });
    } else {
      this.setState({
        newTemplateTags: [...newTemplateTags, tagId],
      });
    }
  };

  getFilteredTemplates = () => {
    const {
      templates,
      searchTerm,
      selectedCategory,
      selectedTags,
      sortBy,
      sortDir,
    } = this.state;
    // Ensure templates is an array
    let filtered = Array.isArray(templates) ? templates : [];

    if (searchTerm) {
      const lowerTerm = searchTerm.toLowerCase();
      filtered = filtered.filter((template) => {
        const name = template.name?.toLowerCase() || "";
        const content = template.content?.toLowerCase() || "";
        const category = template.category?.toLowerCase() || "";
        return (
          name.includes(lowerTerm) ||
          content.includes(lowerTerm) ||
          category.includes(lowerTerm)
        );
      });
    }

    if (selectedCategory) {
      filtered = filtered.filter(
        (template) => template.category === selectedCategory,
      );
    }

    if (selectedTags.length > 0) {
      filtered = filtered.filter((template) =>
        selectedTags.every(
          (tagId) =>
            Array.isArray(template.tags) && template.tags.includes(tagId),
        ),
      );
    }

    // Sort templates
    filtered.sort((a, b) => {
      let aValue, bValue;

      switch (sortBy) {
        case "name":
          aValue = a.name?.toLowerCase() || "";
          bValue = b.name?.toLowerCase() || "";
          break;
        case "usageCount":
          aValue = a.usageCount || 0;
          bValue = b.usageCount || 0;
          break;
        case "createdAt":
          aValue = new Date(a.createdAt || 0).getTime();
          bValue = new Date(b.createdAt || 0).getTime();
          break;
        case "category":
          aValue = a.category || "";
          bValue = b.category || "";
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortDir === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDir === "asc" ? 1 : -1;
      return 0;
    });

    return filtered;
  };

  render() {
    const {
      newTemplateName,
      newTemplateContent,
      newTemplateCategory,
      newTemplateTags,
      showAddForm,
      loading,
      saving,
      searchTerm,
      selectedCategory,
      selectedTags,
      categories,
      tags,
    } = this.state;
    const filteredTemplates = this.getFilteredTemplates();

    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
        <div
          className="bg-white rounded-xl shadow-2xl w-[90vw] md:w-[80vw] lg:w-[70vw] max-w-5xl h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-300 ring-1 ring-slate-900/5"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="h-14 px-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-slate-100 text-slate-900 rounded-lg flex items-center justify-center">
                <HiDocumentText size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Caption Templates
                </h3>
                {this.props.platform && (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span
                      className={cn(
                        "w-1.5 h-1.5 rounded-full",
                        this.props.platform === "facebook"
                          ? "bg-slate-900"
                          : this.props.platform === "instagram"
                            ? "bg-slate-500"
                            : "bg-slate-400",
                      )}
                    ></span>
                    <span className="text-[10px] text-slate-500 capitalize">
                      {this.props.platform}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* View Mode Toggle */}
              <div className="flex items-center bg-slate-100 rounded-lg p-0.5">
                <button
                  onClick={() => this.handleViewModeChange("grid")}
                  className={cn(
                    "px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition-colors",
                    this.state.viewMode === "grid"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-900",
                  )}
                >
                  Grid
                </button>
                <button
                  onClick={() => this.handleViewModeChange("list")}
                  className={cn(
                    "px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition-colors",
                    this.state.viewMode === "list"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-900",
                  )}
                >
                  List
                </button>
              </div>
              <button
                onClick={this.props.onClose}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <HiXMark size={20} />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 flex overflow-hidden">
            {/* LEFT SIDEBAR - Categories & Tags */}
            <div className="w-64 border-r border-slate-200 bg-slate-50 flex flex-col shrink-0">
              <div className="p-3 border-b border-slate-200">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 px-1">
                  Categories
                </h4>
                <div className="space-y-1">
                  <button
                    onClick={() => this.setState({ selectedCategory: "" })}
                    className={cn(
                      "w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-between group min-h-[36px]",
                      !selectedCategory
                        ? "bg-slate-200 text-slate-900"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                    )}
                  >
                    <span className="truncate">All Categories</span>
                    <div className="flex items-center justify-center w-5 h-5 shrink-0">
                      {!selectedCategory && <HiCheck size={14} />}
                    </div>
                  </button>
                  <div className="max-h-[30vh] overflow-y-auto custom-scrollbar space-y-1">
                    {Array.isArray(categories) &&
                      categories.map((cat) => {
                        const catName =
                          typeof cat === "object" ? cat.name : cat;
                        const catId = typeof cat === "object" ? cat.id : cat;
                        return (
                          <div
                            key={catId}
                            onContextMenu={(e) =>
                              this.handleContextMenu(e, "category", cat)
                            }
                            className={cn(
                              "group relative flex items-center justify-between w-full px-3 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors min-h-[36px]",
                              selectedCategory === catName
                                ? "bg-slate-200 text-slate-900"
                                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                            )}
                            onClick={() =>
                              this.setState({ selectedCategory: catName })
                            }
                          >
                            <span className="truncate pr-1">{catName}</span>
                            <div className="flex items-center gap-1 bg-inherit shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-slate-900 transition-colors"
                                title="Rename Category"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (typeof cat === "object") {
                                    this.setState({
                                      categoryModal: {
                                        isOpen: true,
                                        id: cat.id,
                                        name: cat.name,
                                      },
                                    });
                                  } else {
                                    toast.error(
                                      "Cannot edit legacy string categories",
                                    );
                                  }
                                }}
                              >
                                <HiPencil size={12} />
                              </button>
                              <button
                                className="p-1 hover:bg-red-50 rounded text-slate-400 hover:text-red-500 transition-colors"
                                title="Delete Category"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (typeof cat === "object") {
                                    this.handleDeleteCategory(cat.id);
                                  } else {
                                    toast.error(
                                      "Cannot delete legacy string categories",
                                    );
                                  }
                                }}
                              >
                                <HiTrash size={12} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                  <div className="pt-2 mt-2 border-t border-slate-100 px-1">
                    {this.state.isCreatingCategory ? (
                      <div className="flex items-center gap-1 animate-in fade-in zoom-in-95">
                        <input
                          type="text"
                          placeholder="New Category Name"
                          className="flex-1 min-w-0 bg-white border border-slate-300 rounded px-2 py-1.5 text-xs focus:ring-1 focus:ring-slate-900 outline-none"
                          autoFocus
                          value={this.state.newCategoryNameInput || ""}
                          onChange={(e) =>
                            this.setState({
                              newCategoryNameInput: e.target.value,
                            })
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") this.handleCreateCategory();
                            if (e.key === "Escape")
                              this.setState({ isCreatingCategory: false });
                          }}
                        />
                        <button
                          onClick={this.handleCreateCategory}
                          className="p-1.5 bg-slate-900 text-white rounded hover:bg-slate-800 transition-colors"
                        >
                          <HiCheck size={12} />
                        </button>
                        <button
                          onClick={() =>
                            this.setState({ isCreatingCategory: false })
                          }
                          className="p-1.5 text-slate-500 hover:bg-slate-100 rounded transition-colors"
                        >
                          <HiXMark size={12} />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() =>
                          this.setState({
                            isCreatingCategory: true,
                            newCategoryNameInput: "",
                          })
                        }
                        className="w-full flex items-center justify-center gap-1.5 px-3 py-2 border border-dashed border-slate-300 rounded-lg text-xs font-medium text-slate-500 hover:bg-white hover:text-slate-800 transition-colors"
                      >
                        <HiPlus size={12} /> New Category
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div className="p-3 flex-1 overflow-y-auto">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 px-1">
                  Tags
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {Array.isArray(tags) &&
                    tags.map((tag) => (
                      <button
                        key={tag.id}
                        onClick={() => {
                          const newSelected = selectedTags.includes(tag.id)
                            ? selectedTags.filter((id) => id !== tag.id)
                            : [...selectedTags, tag.id];
                          this.setState({ selectedTags: newSelected });
                        }}
                        className={cn(
                          "px-2 py-1 text-[10px] font-medium rounded-md border transition-colors whitespace-nowrap",
                          selectedTags.includes(tag.id)
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-white text-slate-600 border-slate-200 hover:border-slate-300",
                        )}
                      >
                        {tag.name}
                      </button>
                    ))}
                </div>
              </div>
            </div>

            {/* RIGHT MAIN CONTENT */}
            <div className="flex-1 flex flex-col bg-white">
              {/* Toolbar */}
              {!showAddForm && (
                <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-3">
                  <div className="relative flex-1 max-w-md">
                    <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input
                      type="text"
                      placeholder="Search templates..."
                      value={searchTerm}
                      onChange={(e) =>
                        this.setState({ searchTerm: e.target.value })
                      }
                      className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:bg-white transition-all"
                    />
                  </div>
                  <div className="flex items-center gap-2 ml-auto">
                    <div className="hidden sm:flex items-center gap-2 mr-2">
                      <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                        Sort by:
                      </span>
                      <select
                        value={`${this.state.sortBy}-${this.state.sortDir}`}
                        onChange={(e) => {
                          const [sortBy, sortDir] = e.target.value.split("-");
                          this.setState({ sortBy, sortDir });
                        }}
                        className="px-2 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none hover:border-slate-300 cursor-pointer text-slate-700"
                      >
                        <option value="usageCount-desc">Most Used</option>
                        <option value="usageCount-asc">Least Used</option>
                        <option value="name-asc">A-Z</option>
                        <option value="name-desc">Z-A</option>
                        <option value="createdAt-desc">Newest</option>
                        <option value="createdAt-asc">Oldest</option>
                      </select>
                    </div>
                    <button
                      onClick={() => this.setState({ showAddForm: true })}
                      className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition-colors shadow-sm whitespace-nowrap"
                    >
                      <HiPlus className="w-4 h-4" /> New Template
                    </button>
                  </div>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-slate-50/30">
                {showAddForm ? (
                  <div className="max-w-2xl mx-auto mt-4 bg-white border border-slate-200 rounded-xl shadow-lg p-6 animate-in slide-in-from-bottom-4 duration-300">
                    <h4 className="text-base font-bold text-slate-900 mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
                      <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shadow-md">
                        {this.state.editingTemplate ? (
                          <HiPencil size={14} />
                        ) : (
                          <HiPlus size={16} />
                        )}
                      </div>
                      {this.state.editingTemplate
                        ? "Edit Caption Template"
                        : "Create New Template"}
                    </h4>

                    <div className="space-y-5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Template Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Weekly Product Showcase"
                          value={newTemplateName}
                          onChange={(e) =>
                            this.setState({ newTemplateName: e.target.value })
                          }
                          className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Caption Content{" "}
                          <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          placeholder="Write your caption template here..."
                          value={newTemplateContent}
                          onChange={(e) =>
                            this.setState({
                              newTemplateContent: e.target.value,
                            })
                          }
                          className="w-full px-4 py-3 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 min-h-[160px] resize-none transition-all text-slate-600 leading-relaxed"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-5">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Category
                          </label>
                          <div className="relative">
                            <select
                              value={newTemplateCategory}
                              onChange={(e) =>
                                this.setState({
                                  newTemplateCategory: e.target.value,
                                })
                              }
                              className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 appearance-none bg-white"
                            >
                              <option value="">Select Category</option>
                              {Array.isArray(categories) &&
                                categories.map((cat) => {
                                  const catName =
                                    typeof cat === "object" ? cat.name : cat;
                                  const catId =
                                    typeof cat === "object" ? cat.id : cat;
                                  return (
                                    <option key={catId} value={catName}>
                                      {catName}
                                    </option>
                                  );
                                })}
                            </select>
                            <HiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Tags
                          </label>
                          <div className="flex flex-wrap gap-1.5 border border-slate-200 rounded-lg p-2 min-h-[42px] bg-slate-50">
                            {Array.isArray(tags) &&
                              tags.map((tag) => (
                                <button
                                  key={tag.id}
                                  onClick={() => this.handleTagToggle(tag.id)}
                                  className={cn(
                                    "px-2 py-0.5 text-[10px] font-medium rounded border transition-colors",
                                    newTemplateTags.includes(tag.id)
                                      ? "bg-slate-900 text-white border-slate-900"
                                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-400",
                                  )}
                                >
                                  {tag.name}
                                </button>
                              ))}
                            {(!tags || tags.length === 0) && (
                              <span className="text-xs text-slate-400 italic px-1">
                                No tags available
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="pt-6 border-t border-slate-100 flex gap-3 justify-end">
                        <button
                          onClick={() =>
                            this.setState({
                              showAddForm: false,
                              editingTemplate: null,
                              newTemplateName: "",
                              newTemplateContent: "",
                              newTemplateCategory: "",
                              newTemplateTags: [],
                            })
                          }
                          className="px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={
                            this.state.editingTemplate
                              ? this.handleUpdateTemplate
                              : this.handleAddTemplate
                          }
                          disabled={saving}
                          className="px-6 py-2 text-sm font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
                        >
                          {saving && (
                            <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                          )}
                          {saving
                            ? "Saving..."
                            : this.state.editingTemplate
                              ? "Update Changes"
                              : "Save Template"}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : this.state.previewTemplate ? (
                  <div className="max-w-xl mx-auto mt-2 bg-white border border-slate-200 rounded-xl shadow-lg p-0 animate-in slide-in-from-right-4 duration-200 overflow-hidden">
                    <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <HiEye className="text-slate-500" />
                        Preview Template
                      </h4>
                      <button
                        onClick={this.handleClosePreview}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg"
                      >
                        <HiXMark size={16} />
                      </button>
                    </div>
                    <div className="p-5">
                      <h3 className="text-lg font-bold text-slate-900 mb-3">
                        {this.state.previewTemplate.name}
                      </h3>
                      <div className="bg-slate-50 border border-slate-100 rounded-lg p-4 mb-4">
                        <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                          {this.state.previewTemplate.content}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2 mb-6">
                        {this.state.previewTemplate.category && (
                          <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs font-medium rounded border border-slate-200">
                            {this.state.previewTemplate.category}
                          </span>
                        )}
                        {this.state.previewTemplate.usageCount > 0 && (
                          <span className="px-2 py-1 bg-green-50 text-green-700 text-xs font-medium rounded border border-green-100 flex items-center gap-1">
                            <HiChartBar size={12} /> Used{" "}
                            {this.state.previewTemplate.usageCount} times
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() =>
                          this.handleSelectTemplate(this.state.previewTemplate)
                        }
                        className="w-full py-2.5 bg-slate-900 text-white text-sm font-bold rounded-lg hover:bg-slate-800 transition-colors shadow-sm"
                      >
                        Insert This Template
                      </button>
                    </div>
                  </div>
                ) : loading ? (
                  <div className="h-64 flex flex-col items-center justify-center">
                    <div className="w-8 h-8 border-3 border-slate-900 border-t-transparent rounded-full animate-spin mb-3"></div>
                    <p className="text-xs text-slate-400 font-medium tracking-wide uppercase">
                      Loading templates...
                    </p>
                  </div>
                ) : filteredTemplates.length === 0 ? (
                  <div className="h-64 flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                    <div className="w-14 h-14 bg-white rounded-full shadow-sm flex items-center justify-center mb-4">
                      <HiOutlineBookmark size={24} className="text-slate-300" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">
                      No templates found
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-[200px]">
                      {searchTerm || selectedCategory || selectedTags.length > 0
                        ? "Adjust your filters to find what you need."
                        : "Create your first caption template to get started."}
                    </p>
                    {!searchTerm &&
                      !selectedCategory &&
                      selectedTags.length === 0 && (
                        <button
                          onClick={() => this.setState({ showAddForm: true })}
                          className="mt-4 px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition-colors shadow-sm"
                        >
                          Create Template
                        </button>
                      )}
                  </div>
                ) : (
                  <div
                    className={cn(
                      "pb-10",
                      this.state.viewMode === "grid"
                        ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                        : "flex flex-col space-y-2",
                    )}
                  >
                    {filteredTemplates.map((template) =>
                      this.state.viewMode === "list" ? (
                        // LIST VIEW ITEM
                        <div
                          key={template.id}
                          onClick={() => this.handleSelectTemplate(template)}
                          onContextMenu={(e) =>
                            this.handleContextMenu(e, "template", template)
                          }
                          className={cn(
                            "group flex items-center gap-4 p-3 bg-white border border-slate-200 cursor-pointer transition-all mb-2",
                            this.state.selectedTemplate?.id === template.id
                              ? "border-slate-900 ring-1 ring-slate-900"
                              : "hover:border-slate-400",
                          )}
                        >
                          <div className="w-10 h-10 bg-slate-50 flex items-center justify-center shrink-0 text-slate-400 font-bold text-xs uppercase border border-slate-100 italic">
                            {template.name.substring(0, 2)}
                          </div>
                          <div className="flex-1 min-w-0 flex flex-col justify-center">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-slate-900 text-sm truncate uppercase tracking-tight">
                                {template.name}
                              </span>
                              <div className="flex items-center gap-3 shrink-0">
                                <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1">
                                  <HiChartBar
                                    size={10}
                                    className="text-slate-300"
                                  />{" "}
                                  {template.usageCount || 0} DEPLOYS
                                </span>
                                <span className="text-[10px] font-medium text-slate-300 shrink-0">
                                  {formatDate(template.createdAt)}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 mt-1">
                              {template.category && (
                                <span className="text-xs font-medium text-slate-400 shrink-0">
                                  {template.category}
                                </span>
                              )}
                              <span className="text-xs text-slate-500 truncate font-medium flex-1 opacity-80">
                                {template.content}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all pl-3 border-l border-slate-50 shrink-0">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                this.handleEditTemplate(template);
                              }}
                              className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                            >
                              <HiPencil size={14} />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                this.handleDeleteTemplate(template.id, e);
                              }}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                            >
                              <HiTrash size={14} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          key={template.id}
                          onClick={() => this.handleSelectTemplate(template)}
                          onContextMenu={(e) =>
                            this.handleContextMenu(e, "template", template)
                          }
                          className={cn(
                            "group p-4 bg-white border border-slate-200 cursor-pointer transition-all flex flex-col h-[200px] relative font-sans",
                            this.state.selectedTemplate?.id === template.id
                              ? "border-slate-900 ring-1 ring-slate-900"
                              : "hover:border-slate-400",
                          )}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex-1 min-w-0">
                              <h4 className="font-bold text-slate-900 text-[13px] leading-tight truncate uppercase tracking-tight">
                                {template.name}
                              </h4>
                              {template.category && (
                                <div className="mt-1 text-xs font-medium text-slate-400">
                                  {template.category}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-1">
                              {template.isFavorite ? (
                                <HiStar className="w-3.5 h-3.5 text-amber-500 fill-current" />
                              ) : (
                                <HiOutlineStar className="w-3.5 h-3.5 text-slate-200 group-hover:text-slate-400 transition-colors" />
                              )}
                            </div>
                          </div>

                          <div className="flex-1 mb-4 overflow-hidden pt-1">
                            <p className="text-slate-500 text-[11px] line-clamp-4 leading-relaxed font-medium">
                              {template.content}
                            </p>
                          </div>

                          <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-50">
                            <div className="flex flex-col gap-0.5">
                              <div className="flex items-center gap-1.5 text-[10px] font-medium text-slate-400">
                                <HiChartBar className="w-3 h-3 text-slate-300" />
                                <span>{template.usageCount || 0} DEPLOYS</span>
                              </div>
                              <div className="text-[10px] font-medium text-slate-300">
                                {formatDate(template.createdAt)}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all pl-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  this.handleEditTemplate(template);
                                }}
                                className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                              >
                                <HiPencil size={14} />
                              </button>
                              <button
                                onClick={(e) =>
                                  this.handleDeleteTemplate(template.id, e)
                                }
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                              >
                                <HiTrash size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="h-12 bg-slate-50 border-t border-slate-100 flex items-center justify-between px-6 text-[10px] text-slate-500 shrink-0">
            <div className="flex items-center gap-4">
              <span>Total Templates: {filteredTemplates.length}</span>
            </div>
            <div>
              Press{" "}
              <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[9px] font-mono mx-1">
                ESC
              </kbd>{" "}
              to close
            </div>
          </div>
        </div>

        {/* Context Menu Portal */}
        {this.state.contextMenu.show && (
          <div
            style={{
              top: Math.min(this.state.contextMenu.y, window.innerHeight - 150),
              left: Math.min(this.state.contextMenu.x, window.innerWidth - 160),
            }}
            className="fixed z-[9999] bg-white shadow-xl shadow-slate-200 border border-slate-200 rounded-lg py-1 w-40 flex flex-col text-xs font-medium animate-in fade-in zoom-in-95 duration-100"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                this.handleEditFromContext();
                this.closeContextMenu();
              }}
              className="px-3 py-2 text-left hover:bg-slate-50 text-slate-700 flex items-center gap-2 transition-colors"
            >
              <HiPencil size={14} className="text-slate-400" /> Edit
            </button>

            {this.state.contextMenu.type === "template" && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  this.handleDuplicateTemplate(this.state.contextMenu.item);
                  this.closeContextMenu();
                }}
                className="px-3 py-2 text-left hover:bg-slate-50 text-slate-700 flex items-center gap-2 transition-colors"
              >
                <HiDocumentDuplicate size={14} className="text-slate-400" />{" "}
                Duplicate
              </button>
            )}

            <button
              onClick={(e) => {
                e.stopPropagation();
                this.handleDeleteFromContext();
                this.closeContextMenu();
              }}
              className="px-3 py-2 text-left hover:bg-red-50 text-red-600 flex items-center gap-2 border-t border-slate-50 transition-colors"
            >
              <HiTrash size={14} className="text-red-400" /> Delete
            </button>
          </div>
        )}

        {/* Edit Category Modal */}
        {this.state.categoryModal.isOpen && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden animate-in zoom-in-95 duration-300">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Edit Category
                </h3>
                <button
                  onClick={() =>
                    this.setState({
                      categoryModal: { isOpen: false, id: null, name: "" },
                    })
                  }
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
                >
                  <HiXMark size={18} />
                </button>
              </div>
              <div className="p-5">
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  Category Name
                </label>
                <input
                  type="text"
                  value={this.state.categoryModal.name}
                  onChange={(e) =>
                    this.setState({
                      categoryModal: {
                        ...this.state.categoryModal,
                        name: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all"
                  autoFocus
                  onKeyDown={(e) =>
                    e.key === "Enter" && this.handleSaveCategoryEdit()
                  }
                />
              </div>
              <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
                <button
                  onClick={() =>
                    this.setState({
                      categoryModal: { isOpen: false, id: null, name: "" },
                    })
                  }
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={this.handleSaveCategoryEdit}
                  disabled={saving}
                  className="px-5 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition-all disabled:opacity-50"
                >
                  {saving ? "Updating..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Shared Confirmation Modal */}
        <ConfirmationModal
          isOpen={this.state.confirmModal.isOpen}
          title={this.state.confirmModal.title}
          message={this.state.confirmModal.message}
          variant={this.state.confirmModal.type}
          onConfirm={async () => {
            if (this.state.confirmModal.onConfirm) {
              await this.state.confirmModal.onConfirm();
            }
            this.setState({
              confirmModal: { ...this.state.confirmModal, isOpen: false },
            });
          }}
          onClose={() =>
            this.setState({
              confirmModal: { ...this.state.confirmModal, isOpen: false },
            })
          }
        />
      </div>
    );
  }
}

export default CaptionTemplateManager;
