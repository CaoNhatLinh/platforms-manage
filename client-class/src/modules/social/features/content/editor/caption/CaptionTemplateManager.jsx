import React, { Component } from "react";
import {
  HiDocumentText,
  HiPlus,
  HiTrash,
  HiOutlineBookmark,
  HiXMark,
  HiMagnifyingGlass,
  HiPencil,
  HiDocumentDuplicate,
} from "react-icons/hi2";
import { toast } from "react-hot-toast";
import captionTemplateService from "../../../../services/captionTemplateService";
import { cn } from "../../../../utils/uiUtils";
import { logError, logInfo } from "../../../../utils/logger";
import ConfirmationModal from "../../../shared/ui/ConfirmationModal";

import TemplateItem from "./TemplateItem";
import { filterAndSortTemplates } from "./TemplateFilters";
import TemplateCategorySidebar from "./TemplateCategorySidebar";
import TemplateForm from "./TemplateForm";
import TemplatePreviewPanel from "./TemplatePreviewPanel";

class CaptionTemplateManager extends Component {
  constructor(props) {
    super(props);
    this.state = {
      templates: [],
      categories: [],
      tags: [],
      searchTerm: "",
      showAddForm: false,
      isLoading: true,
      isSaving: false,
      selectedCategory: "",
      selectedTags: [],
      editingTemplate: null,
      duplicatingTemplate: null,
      previewTemplate: null,
      sortBy: "usageCount",
      sortDir: "desc",
      viewMode: "grid",
      contextMenu: { show: false, x: 0, y: 0, type: null, item: null },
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
      this.setState({ isLoading: true });
      const response = await captionTemplateService.getTemplates({
        platform: this.props.platform,
        includeUsage: true,
      });
      if (response.success) {
        const templates = Array.isArray(response.data) ? response.data : [];

        const categoriesFromTemplates = new Set(this.state.categories);
        templates.forEach((t) => {
          if (t.category) categoriesFromTemplates.add(t.category);
        });

        this.setState({
          templates,
          isLoading: false,
          categories: Array.from(categoriesFromTemplates).sort(),
        });
      } else {
        logError("Failed to load templates", response.message);
        toast.error("Failed to load caption templates");
        this.setState({ templates: [], isLoading: false });
      }
    } catch (error) {
      logError("Failed to load templates", error);
      toast.error("Failed to load caption templates");
      this.setState({ isLoading: false });
    }
  };

  fetchCategories = async () => {
    try {
      let response = await captionTemplateService.getCategoriesWithDetails();
      if (response.success && response.data) {
        this.setState({ categories: response.data });
      } else {
        response = await captionTemplateService.getCategories();
        if (response.success && response.data) {
          this.setState({ categories: response.data });
        }
      }
    } catch (error) {
      logError("Failed to load categories", error);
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

  // ── Category CRUD (kept for context menu + sidebar callbacks) ──

  handleSaveCategoryEdit = async () => {
    const { categoryModal } = this.state;
    if (!categoryModal.id || !categoryModal.name.trim()) return;

    try {
      this.setState({ isSaving: true });
      const res = await captionTemplateService.updateCategory(
        categoryModal.id,
        { name: categoryModal.name },
      );
      if (res.success) {
        toast.success("Category updated");
        this.setState({
          categoryModal: { isOpen: false, id: null, name: "" },
          isSaving: false,
        });
        this.fetchCategories();
      } else {
        toast.error(res.message || "Failed to update category");
        this.setState({ isSaving: false });
      }
    } catch (error) {
      logError("Error", error);
      toast.error("Failed to update category");
      this.setState({ isSaving: false });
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

  // ── Context menu ──

  handleContextMenu = (e, type, item) => {
    e.preventDefault();
    e.stopPropagation();
    this.setState({
      contextMenu: { show: true, x: e.pageX, y: e.pageY, type, item },
    });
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
      this.setState({ categoryModal: { isOpen: true, id, name } });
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

  // ── Template CRUD ──

  handleAddTemplate = async (formData) => {
    if (!formData.name.trim() || !formData.content.trim()) {
      toast.error("Please enter name and content");
      return;
    }
    try {
      this.setState({ isSaving: true });
      const response = await captionTemplateService.createTemplate({
        name: formData.name.trim(),
        content: formData.content.trim(),
        category: formData.category || null,
        tags: formData.tags,
        platform: this.props.platform || null,
      });
      if (response.success) {
        toast.success("Caption template saved!");
        this.setState({ showAddForm: false, isSaving: false, editingTemplate: null });
        this.fetchTemplates();
      } else {
        toast.error("Failed to save caption template");
        this.setState({ isSaving: false });
      }
    } catch (error) {
      logError("Failed to save", error);
      toast.error("Failed to save caption template");
      this.setState({ isSaving: false });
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

  handleSelectTemplate = (template) => {
    this.recordTemplateUsage(template.id);
    this.props.onSelect(template);
    if (this.props.onClose) this.props.onClose();
  };

  recordTemplateUsage = async (templateId) => {
    try {
      await captionTemplateService.recordUsage(templateId);
    } catch (error) {
      logInfo("Failed to record template usage", error);
    }
  };

  handleEditTemplate = async (template) => {
    try {
      const response = await captionTemplateService.getTemplate(template.id);
      if (response.success) {
        this.setState({ editingTemplate: response.data, showAddForm: true });
      } else {
        toast.error("Failed to load template for editing");
      }
    } catch (error) {
      logError("Failed to load template", error);
      toast.error("Failed to load template for editing");
    }
  };

  handleUpdateTemplate = async (templateId, formData) => {
    if (!formData.name.trim() || !formData.content.trim()) {
      toast.error("Please enter name and content");
      return;
    }
    try {
      this.setState({ isSaving: true });
      const response = await captionTemplateService.updateTemplate(templateId, {
        name: formData.name.trim(),
        content: formData.content.trim(),
        category: formData.category || null,
        tags: formData.tags,
      });
      if (response.success) {
        toast.success("Caption template updated!");
        this.setState({ editingTemplate: null, showAddForm: false, isSaving: false });
        this.fetchTemplates();
      } else {
        toast.error("Failed to update caption template");
        this.setState({ isSaving: false });
      }
    } catch (error) {
      logError("Failed to update", error);
      toast.error("Failed to update caption template");
      this.setState({ isSaving: false });
    }
  };

  handleDuplicateTemplate = async (template) => {
    try {
      this.setState({ duplicatingTemplate: template.id });
      const response = await captionTemplateService.duplicateTemplate(template.id);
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

  // ── Simple UI handlers ──

  handlePreviewTemplate = (template) => {
    this.setState({ previewTemplate: template });
  };
  handleClosePreview = () => {
    this.setState({ previewTemplate: null });
  };
  handleStopPropagation = (e) => {
    e.stopPropagation();
  };
  handleSetViewModeClick = (e) => {
    this.setState({ viewMode: e.currentTarget.dataset.viewMode });
  };
  handleSearchTermChange = (e) => {
    this.setState({ searchTerm: e.target.value });
  };
  handleSortSelectChange = (e) => {
    const [sortBy, sortDir] = e.target.value.split("-");
    this.setState({ sortBy, sortDir });
  };
  handleShowAddForm = () => {
    this.setState({ showAddForm: true, editingTemplate: null });
  };
  handleCancelForm = () => {
    this.setState({ showAddForm: false, editingTemplate: null });
  };
  handleInsertPreviewTemplate = () => {
    this.handleSelectTemplate(this.state.previewTemplate);
  };
  handleTemplateItemClick = (e) => {
    const templateId = e.currentTarget.dataset.templateId;
    const template = this.state.templates.find(t => String(t.id) === templateId);
    if (template) this.handleSelectTemplate(template);
  };
  handleTemplateContextMenu = (e) => {
    const templateId = e.currentTarget.dataset.templateId;
    const template = this.state.templates.find(t => String(t.id) === templateId);
    if (template) this.handleContextMenu(e, "template", template);
  };
  handleEditTemplateClick = (e) => {
    e.stopPropagation();
    const templateId = e.currentTarget.dataset.templateId;
    const template = this.state.templates.find(t => String(t.id) === templateId);
    if (template) this.handleEditTemplate(template);
  };
  handleDeleteTemplateClick = (e) => {
    e.stopPropagation();
    const templateId = e.currentTarget.dataset.templateId;
    this.handleDeleteTemplate(templateId, e);
  };
  handleContextMenuEditClick = (e) => {
    e.stopPropagation();
    this.handleEditFromContext();
    this.closeContextMenu();
  };
  handleContextMenuDuplicateClick = (e) => {
    e.stopPropagation();
    this.handleDuplicateTemplate(this.state.contextMenu.item);
    this.closeContextMenu();
  };
  handleContextMenuDeleteClick = (e) => {
    e.stopPropagation();
    this.handleDeleteFromContext();
    this.closeContextMenu();
  };
  handleCloseCategoryModal = () => {
    this.setState({ categoryModal: { isOpen: false, id: null, name: "" } });
  };
  handleCategoryModalNameChange = (e) => {
    this.setState({
      categoryModal: { ...this.state.categoryModal, name: e.target.value },
    });
  };
  handleCategoryModalKeyDown = (e) => {
    if (e.key === "Enter") this.handleSaveCategoryEdit();
  };
  handleConfirmModalConfirm = async () => {
    if (this.state.confirmModal.onConfirm) await this.state.confirmModal.onConfirm();
    this.setState({ confirmModal: { ...this.state.confirmModal, isOpen: false } });
  };
  handleConfirmModalClose = () => {
    this.setState({ confirmModal: { ...this.state.confirmModal, isOpen: false } });
  };

  // ── Sidebar callbacks ──

  handleCategorySelect = (catName) => {
    this.setState({ selectedCategory: catName });
  };
  handleClearCategory = () => {
    this.setState({ selectedCategory: "" });
  };
  handleCategoryEdit = (cat) => {
    this.setState({ categoryModal: { isOpen: true, id: cat.id, name: cat.name } });
  };
  handleTagToggle = (tagId) => {
    const { selectedTags } = this.state;
    this.setState({
      selectedTags: selectedTags.includes(tagId)
        ? selectedTags.filter(id => id !== tagId)
        : [...selectedTags, tagId],
    });
  };
  handleCategoryContextMenu = (e, cat) => {
    this.handleContextMenu(e, "category", cat);
  };

  getFilteredTemplates = () => {
    const { templates, searchTerm, selectedCategory, selectedTags, sortBy, sortDir } = this.state;
    return filterAndSortTemplates(templates, { searchTerm, selectedCategory, selectedTags, sortBy, sortDir });
  };

  render() {
    const {
      showAddForm,
      isLoading,
      isSaving,
      searchTerm,
      selectedCategory,
      selectedTags,
      categories,
      tags,
      editingTemplate,
      previewTemplate,
    } = this.state;
    const filteredTemplates = this.getFilteredTemplates();

    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
        <div
          className="bg-white rounded-xl shadow-2xl w-[90vw] md:w-[80vw] lg:w-[70vw] max-w-5xl h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-300 ring-1 ring-slate-900/5"
          onClick={this.handleStopPropagation}
        >
          {/* Header */}
          <div className="h-14 px-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-slate-100 text-slate-900 rounded-lg flex items-center justify-center">
                <HiDocumentText size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Caption Templates</h3>
                {this.props.platform && (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={cn("w-1.5 h-1.5 rounded-full",
                      this.props.platform === "facebook" ? "bg-slate-900"
                        : this.props.platform === "instagram" ? "bg-slate-500" : "bg-slate-400"
                    )}></span>
                    <span className="text-[10px] text-slate-500 capitalize">{this.props.platform}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-slate-100 rounded-lg p-0.5">
                <button data-view-mode="grid" onClick={this.handleSetViewModeClick}
                  className={cn("px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition-colors",
                    this.state.viewMode === "grid" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"
                  )}>Grid</button>
                <button data-view-mode="list" onClick={this.handleSetViewModeClick}
                  className={cn("px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition-colors",
                    this.state.viewMode === "list" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"
                  )}>List</button>
              </div>
              <button onClick={this.props.onClose}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors">
                <HiXMark size={20} />
              </button>
            </div>
          </div>

          {/* Body: Sidebar + Content */}
          <div className="flex-1 flex overflow-hidden">
            <TemplateCategorySidebar
              categories={categories}
              tags={tags}
              selectedCategory={selectedCategory}
              selectedTags={selectedTags}
              onCategorySelect={this.handleCategorySelect}
              onClearCategory={this.handleClearCategory}
              onCategoryEdit={this.handleCategoryEdit}
              onCategoryDelete={this.handleDeleteCategory}
              onTagToggle={this.handleTagToggle}
              onCategoryContextMenu={this.handleCategoryContextMenu}
              onCategoriesChanged={this.fetchCategories}
            />

            <div className="flex-1 flex flex-col bg-white">
              {/* Search bar (hidden when form is open) */}
              {!showAddForm && (
                <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-3">
                  <div className="relative flex-1 max-w-md">
                    <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input type="text" placeholder="Search templates..." value={searchTerm}
                      onChange={this.handleSearchTermChange}
                      className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:bg-white transition-all" />
                  </div>
                  <div className="flex items-center gap-2 ml-auto">
                    <div className="hidden sm:flex items-center gap-2 mr-2">
                      <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Sort by:</span>
                      <select value={`${this.state.sortBy}-${this.state.sortDir}`}
                        onChange={this.handleSortSelectChange}
                        className="px-2 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none hover:border-slate-300 cursor-pointer text-slate-700">
                        <option value="usageCount-desc">Most Used</option>
                        <option value="usageCount-asc">Least Used</option>
                        <option value="name-asc">A-Z</option>
                        <option value="name-desc">Z-A</option>
                        <option value="createdAt-desc">Newest</option>
                        <option value="createdAt-asc">Oldest</option>
                      </select>
                    </div>
                    <button onClick={this.handleShowAddForm}
                      className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition-colors shadow-sm whitespace-nowrap">
                      <HiPlus className="w-4 h-4" /> New Template
                    </button>
                  </div>
                </div>
              )}

              {/* Main content area */}
              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-slate-50/30">
                {showAddForm ? (
                  <TemplateForm
                    editingTemplate={editingTemplate}
                    categories={categories}
                    availableTags={tags}
                    isSaving={isSaving}
                    onSave={this.handleAddTemplate}
                    onUpdate={this.handleUpdateTemplate}
                    onCancel={this.handleCancelForm}
                  />
                ) : previewTemplate ? (
                  <TemplatePreviewPanel
                    template={previewTemplate}
                    onClose={this.handleClosePreview}
                    onInsert={this.handleInsertPreviewTemplate}
                  />
                ) : isLoading ? (
                  <div className="h-64 flex flex-col items-center justify-center">
                    <div className="w-8 h-8 border-3 border-slate-900 border-t-transparent rounded-full animate-spin mb-3"></div>
                    <p className="text-xs text-slate-400 font-medium tracking-wide uppercase">Loading templates...</p>
                  </div>
                ) : filteredTemplates.length === 0 ? (
                  <div className="h-64 flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                    <div className="w-14 h-14 bg-white rounded-full shadow-sm flex items-center justify-center mb-4">
                      <HiOutlineBookmark size={24} className="text-slate-300" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">No templates found</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-[200px]">
                      {searchTerm || selectedCategory || selectedTags.length > 0
                        ? "Adjust your filters to find what you need."
                        : "Create your first caption template to get started."}
                    </p>
                    {!searchTerm && !selectedCategory && selectedTags.length === 0 && (
                      <button onClick={this.handleShowAddForm}
                        className="mt-4 px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition-colors shadow-sm">
                        Create Template
                      </button>
                    )}
                  </div>
                ) : (
                  <div className={cn("pb-10",
                    this.state.viewMode === "grid"
                      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                      : "flex flex-col space-y-2"
                  )}>
                    {filteredTemplates.map(template => (
                      <TemplateItem
                        key={template.id}
                        template={template}
                        viewMode={this.state.viewMode}
                        onItemClick={this.handleTemplateItemClick}
                        onContextMenu={this.handleTemplateContextMenu}
                        onEditClick={this.handleEditTemplateClick}
                        onDeleteClick={this.handleDeleteTemplateClick}
                      />
                    ))}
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
            <div>Press <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[9px] font-mono mx-1">ESC</kbd> to close</div>
          </div>
        </div>

        {/* Context menu */}
        {this.state.contextMenu.show && (
          <div
            style={{
              top: Math.min(this.state.contextMenu.y, window.innerHeight - 150),
              left: Math.min(this.state.contextMenu.x, window.innerWidth - 160),
            }}
            className="fixed z-[9999] bg-white shadow-xl shadow-slate-200 border border-slate-200 rounded-lg py-1 w-40 flex flex-col text-xs font-medium animate-in fade-in zoom-in-95 duration-100"
            onClick={this.handleStopPropagation}
          >
            <button onClick={this.handleContextMenuEditClick}
              className="px-3 py-2 text-left hover:bg-slate-50 text-slate-700 flex items-center gap-2 transition-colors">
              <HiPencil size={14} className="text-slate-400" /> Edit
            </button>
            {this.state.contextMenu.type === "template" && (
              <button onClick={this.handleContextMenuDuplicateClick}
                className="px-3 py-2 text-left hover:bg-slate-50 text-slate-700 flex items-center gap-2 transition-colors">
                <HiDocumentDuplicate size={14} className="text-slate-400" /> Duplicate
              </button>
            )}
            <button onClick={this.handleContextMenuDeleteClick}
              className="px-3 py-2 text-left hover:bg-red-50 text-red-600 flex items-center gap-2 border-t border-slate-50 transition-colors">
              <HiTrash size={14} className="text-red-400" /> Delete
            </button>
          </div>
        )}

        {/* Category edit modal */}
        {this.state.categoryModal.isOpen && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden animate-in zoom-in-95 duration-300">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Edit Category</h3>
                <button onClick={this.handleCloseCategoryModal}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg transition-colors">
                  <HiXMark size={18} />
                </button>
              </div>
              <div className="p-5">
                <label className="block text-xs font-medium text-slate-500 mb-1.5">Category Name</label>
                <input type="text" value={this.state.categoryModal.name}
                  onChange={this.handleCategoryModalNameChange}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all"
                  autoFocus onKeyDown={this.handleCategoryModalKeyDown} />
              </div>
              <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
                <button onClick={this.handleCloseCategoryModal}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors">Cancel</button>
                <button onClick={this.handleSaveCategoryEdit} disabled={isSaving}
                  className="px-5 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition-all disabled:opacity-50">
                  {isSaving ? "Updating..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        )}

        <ConfirmationModal
          isOpen={this.state.confirmModal.isOpen}
          title={this.state.confirmModal.title}
          message={this.state.confirmModal.message}
          variant={this.state.confirmModal.type}
          onConfirm={this.handleConfirmModalConfirm}
          onClose={this.handleConfirmModalClose}
        />
      </div>
    );
  }
}

export default CaptionTemplateManager;
