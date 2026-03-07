import React, { Component } from 'react';
import { HiPlus, HiTrash, HiCheck, HiXMark, HiPencil } from 'react-icons/hi2';
import { toast } from 'react-hot-toast';
import captionTemplateService from '../../../../services/captionTemplateService';
import { cn } from '../../../../utils/uiUtils';
import { logError } from '../../../../utils/logger';

/**
 * TemplateCategorySidebar — Left sidebar panel in CaptionTemplateManager.
 *
 * Owns:
 *  - Inline category creation (isCreatingCategory + newCategoryNameInput)
 *
 * Delegates to parent (via props):
 *  - Category selection (onCategorySelect, onClearCategory)
 *  - Category edit/delete (onCategoryEdit, onCategoryDelete)
 *  - Tag filter toggle (onTagToggle)
 *  - Category context menu (onCategoryContextMenu)
 *  - Refresh categories after create (onCategoriesChanged)
 */
class TemplateCategorySidebar extends Component {
    constructor(props) {
        super(props);
        this.state = {
            isCreatingCategory: false,
            newCategoryNameInput: '',
        };
    }

    handleStartCreateCategory = () => {
        this.setState({ isCreatingCategory: true, newCategoryNameInput: '' });
    };

    handleCancelCreateCategory = () => {
        this.setState({ isCreatingCategory: false });
    };

    handleNewCategoryNameChange = (e) => {
        this.setState({ newCategoryNameInput: e.target.value });
    };

    handleNewCategoryKeyDown = (e) => {
        if (e.key === 'Enter') this.handleCreateCategory();
        if (e.key === 'Escape') this.setState({ isCreatingCategory: false });
    };

    handleCreateCategory = async () => {
        const { newCategoryNameInput } = this.state;
        if (!newCategoryNameInput || !newCategoryNameInput.trim()) return;

        try {
            const res = await captionTemplateService.createCategory({ name: newCategoryNameInput });
            if (res.success) {
                toast.success('Category created');
                this.setState({ isCreatingCategory: false, newCategoryNameInput: '' });
                if (this.props.onCategoriesChanged) this.props.onCategoriesChanged();
            } else {
                toast.error(res.message || 'Failed to create category');
            }
        } catch (error) {
            logError('Error', error);
            toast.error('Failed to create category');
        }
    };

    handleSelectCategoryFilter = (e) => {
        const catName = e.currentTarget.dataset.categoryName;
        if (this.props.onCategorySelect) this.props.onCategorySelect(catName);
    };

    handleClearCategoryFilter = () => {
        if (this.props.onClearCategory) this.props.onClearCategory();
    };

    handleEditCategoryClick = (e) => {
        e.stopPropagation();
        const index = parseInt(e.currentTarget.dataset.categoryIndex, 10);
        const cat = this.props.categories[index];
        if (typeof cat === 'object') {
            if (this.props.onCategoryEdit) this.props.onCategoryEdit(cat);
        } else {
            toast.error('Cannot edit legacy string categories');
        }
    };

    handleDeleteCategoryClick = (e) => {
        e.stopPropagation();
        const index = parseInt(e.currentTarget.dataset.categoryIndex, 10);
        const cat = this.props.categories[index];
        if (typeof cat === 'object') {
            if (this.props.onCategoryDelete) this.props.onCategoryDelete(cat.id);
        } else {
            toast.error('Cannot delete legacy string categories');
        }
    };

    handleCategoryContextMenu = (e) => {
        const index = parseInt(e.currentTarget.dataset.categoryIndex, 10);
        const cat = this.props.categories[index];
        if (cat && this.props.onCategoryContextMenu) {
            this.props.onCategoryContextMenu(e, cat);
        }
    };

    handleToggleSelectedTag = (e) => {
        const tagId = e.currentTarget.dataset.tagId;
        if (this.props.onTagToggle) this.props.onTagToggle(tagId);
    };

    render() {
        const { categories, tags, selectedCategory, selectedTags } = this.props;
        const { isCreatingCategory, newCategoryNameInput } = this.state;

        return (
            <div className="w-64 border-r border-slate-200 bg-slate-50 flex flex-col shrink-0">
                {/* Categories section */}
                <div className="p-3 border-b border-slate-200">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 px-1">
                        Categories
                    </h4>
                    <div className="space-y-1">
                        <button
                            onClick={this.handleClearCategoryFilter}
                            className={cn(
                                'w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-between group min-h-[36px]',
                                !selectedCategory
                                    ? 'bg-slate-200 text-slate-900'
                                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            )}
                        >
                            <span className="truncate">All Categories</span>
                            <div className="flex items-center justify-center w-5 h-5 shrink-0">
                                {!selectedCategory && <HiCheck size={14} />}
                            </div>
                        </button>
                        <div className="max-h-[30vh] overflow-y-auto custom-scrollbar space-y-1">
                            {Array.isArray(categories) && categories.map((cat, catIndex) => {
                                const catName = typeof cat === 'object' ? cat.name : cat;
                                const catId = typeof cat === 'object' ? cat.id : cat;
                                return (
                                    <div
                                        key={catId}
                                        data-category-index={catIndex}
                                        data-category-name={catName}
                                        onContextMenu={this.handleCategoryContextMenu}
                                        className={cn(
                                            'group relative flex items-center justify-between w-full px-3 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors min-h-[36px]',
                                            selectedCategory === catName
                                                ? 'bg-slate-200 text-slate-900'
                                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                        )}
                                        onClick={this.handleSelectCategoryFilter}
                                    >
                                        <span className="truncate pr-1">{catName}</span>
                                        <div className="flex items-center gap-1 bg-inherit shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button
                                                className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-slate-900 transition-colors"
                                                title="Rename Category"
                                                data-category-index={catIndex}
                                                onClick={this.handleEditCategoryClick}
                                            >
                                                <HiPencil size={12} />
                                            </button>
                                            <button
                                                className="p-1 hover:bg-red-50 rounded text-slate-400 hover:text-red-500 transition-colors"
                                                title="Delete Category"
                                                data-category-index={catIndex}
                                                onClick={this.handleDeleteCategoryClick}
                                            >
                                                <HiTrash size={12} />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="pt-2 mt-2 border-t border-slate-100 px-1">
                            {isCreatingCategory ? (
                                <div className="flex items-center gap-1 animate-in fade-in zoom-in-95">
                                    <input
                                        type="text"
                                        placeholder="New Category Name"
                                        className="flex-1 min-w-0 bg-white border border-slate-300 rounded px-2 py-1.5 text-xs focus:ring-1 focus:ring-slate-900 outline-none"
                                        autoFocus
                                        value={newCategoryNameInput || ''}
                                        onChange={this.handleNewCategoryNameChange}
                                        onKeyDown={this.handleNewCategoryKeyDown}
                                    />
                                    <button
                                        onClick={this.handleCreateCategory}
                                        className="p-1.5 bg-slate-900 text-white rounded hover:bg-slate-800 transition-colors"
                                    >
                                        <HiCheck size={12} />
                                    </button>
                                    <button
                                        onClick={this.handleCancelCreateCategory}
                                        className="p-1.5 text-slate-500 hover:bg-slate-100 rounded transition-colors"
                                    >
                                        <HiXMark size={12} />
                                    </button>
                                </div>
                            ) : (
                                <button
                                    onClick={this.handleStartCreateCategory}
                                    className="w-full flex items-center justify-center gap-1.5 px-3 py-2 border border-dashed border-slate-300 rounded-lg text-xs font-medium text-slate-500 hover:bg-white hover:text-slate-800 transition-colors"
                                >
                                    <HiPlus size={12} /> New Category
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Tags section */}
                <div className="p-3 flex-1 overflow-y-auto">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 px-1">
                        Tags
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                        {Array.isArray(tags) && tags.map(tag => (
                            <button
                                key={tag.id}
                                data-tag-id={tag.id}
                                onClick={this.handleToggleSelectedTag}
                                className={cn(
                                    'px-2 py-1 text-[10px] font-medium rounded-md border transition-colors whitespace-nowrap',
                                    selectedTags.includes(tag.id)
                                        ? 'bg-slate-900 text-white border-slate-900'
                                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                                )}
                            >
                                {tag.name}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        );
    }
}

export default TemplateCategorySidebar;
