import React, { Component } from 'react';
import { HiPlus, HiPencil, HiChevronDown } from 'react-icons/hi2';
import { cn } from '../../../../utils/uiUtils';

/**
 * TemplateForm — Add/Edit form for caption templates.
 *
 * Owns: form-field state (name, content, category, tags).
 * Delegates: actual save/update to parent via onSave / onUpdate.
 */
class TemplateForm extends Component {
    constructor(props) {
        super(props);
        this.state = {
            name: '',
            content: '',
            category: '',
            tags: [],
        };
    }

    componentDidMount() {
        this.syncFromEditingTemplate();
    }

    componentDidUpdate(prevProps) {
        if (prevProps.editingTemplate !== this.props.editingTemplate) {
            this.syncFromEditingTemplate();
        }
    }

    syncFromEditingTemplate() {
        const { editingTemplate } = this.props;
        if (editingTemplate) {
            this.setState({
                name: editingTemplate.name || '',
                content: editingTemplate.content || '',
                category: editingTemplate.category || '',
                tags: editingTemplate.tags || [],
            });
        } else {
            this.setState({ name: '', content: '', category: '', tags: [] });
        }
    }

    handleNameChange = (e) => { this.setState({ name: e.target.value }); };
    handleContentChange = (e) => { this.setState({ content: e.target.value }); };
    handleCategoryChange = (e) => { this.setState({ category: e.target.value }); };

    handleTagToggle = (e) => {
        const tagId = e.currentTarget.dataset.tagId;
        const { tags } = this.state;
        this.setState({
            tags: tags.includes(tagId) ? tags.filter(id => id !== tagId) : [...tags, tagId],
        });
    };

    handleCancel = () => {
        this.setState({ name: '', content: '', category: '', tags: [] });
        if (this.props.onCancel) this.props.onCancel();
    };

    handleSave = () => {
        const { name, content, category, tags } = this.state;
        const { editingTemplate } = this.props;

        if (editingTemplate) {
            if (this.props.onUpdate) this.props.onUpdate(editingTemplate.id, { name, content, category, tags });
        } else {
            if (this.props.onSave) this.props.onSave({ name, content, category, tags });
        }
    };

    render() {
        const { name, content, category, tags } = this.state;
        const { categories, availableTags, editingTemplate, isSaving } = this.props;

        return (
            <div className="max-w-2xl mx-auto mt-4 bg-white border border-slate-200 rounded-xl shadow-lg p-6 animate-in slide-in-from-bottom-4 duration-300">
                <h4 className="text-base font-bold text-slate-900 mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
                    <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shadow-md">
                        {editingTemplate ? <HiPencil size={14} /> : <HiPlus size={16} />}
                    </div>
                    {editingTemplate ? 'Edit Caption Template' : 'Create New Template'}
                </h4>

                <div className="space-y-5">
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Template Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            placeholder="e.g. Weekly Product Showcase"
                            value={name}
                            onChange={this.handleNameChange}
                            className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Caption Content <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            placeholder="Write your caption template here..."
                            value={content}
                            onChange={this.handleContentChange}
                            className="w-full px-4 py-3 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 min-h-[160px] resize-none transition-all text-slate-600 leading-relaxed"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-5">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">Category</label>
                            <div className="relative">
                                <select
                                    value={category}
                                    onChange={this.handleCategoryChange}
                                    className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 appearance-none bg-white"
                                >
                                    <option value="">Select Category</option>
                                    {Array.isArray(categories) && categories.map(cat => {
                                        const catName = typeof cat === 'object' ? cat.name : cat;
                                        const catId = typeof cat === 'object' ? cat.id : cat;
                                        return <option key={catId} value={catName}>{catName}</option>;
                                    })}
                                </select>
                                <HiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">Tags</label>
                            <div className="flex flex-wrap gap-1.5 border border-slate-200 rounded-lg p-2 min-h-[42px] bg-slate-50">
                                {Array.isArray(availableTags) && availableTags.map(tag => (
                                    <button
                                        key={tag.id}
                                        data-tag-id={tag.id}
                                        onClick={this.handleTagToggle}
                                        className={cn(
                                            'px-2 py-0.5 text-[10px] font-medium rounded border transition-colors',
                                            tags.includes(tag.id)
                                                ? 'bg-slate-900 text-white border-slate-900'
                                                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                                        )}
                                    >
                                        {tag.name}
                                    </button>
                                ))}
                                {(!availableTags || availableTags.length === 0) && (
                                    <span className="text-xs text-slate-400 italic px-1">No tags available</span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="pt-6 border-t border-slate-100 flex gap-3 justify-end">
                        <button
                            onClick={this.handleCancel}
                            className="px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={this.handleSave}
                            disabled={isSaving}
                            className="px-6 py-2 text-sm font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
                        >
                            {isSaving && (
                                <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            )}
                            {isSaving ? 'Saving...' : editingTemplate ? 'Update Changes' : 'Save Template'}
                        </button>
                    </div>
                </div>
            </div>
        );
    }
}

export default TemplateForm;
