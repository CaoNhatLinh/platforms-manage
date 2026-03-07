import React, { Component } from 'react';
import { HiEye, HiXMark, HiChartBar } from 'react-icons/hi2';

/**
 * TemplatePreviewPanel — Displays a read-only preview of a caption template.
 * Presentational only. All actions delegated via props.
 */
class TemplatePreviewPanel extends Component {
    render() {
        const { template, onClose, onInsert } = this.props;
        if (!template) return null;

        return (
            <div className="max-w-xl mx-auto mt-2 bg-white border border-slate-200 rounded-xl shadow-lg p-0 animate-in slide-in-from-right-4 duration-200 overflow-hidden">
                <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <HiEye className="text-slate-500" />
                        Preview Template
                    </h4>
                    <button
                        onClick={onClose}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg"
                    >
                        <HiXMark size={16} />
                    </button>
                </div>
                <div className="p-5">
                    <h3 className="text-lg font-bold text-slate-900 mb-3">{template.name}</h3>
                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-4 mb-4">
                        <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                            {template.content}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2 mb-6">
                        {template.category && (
                            <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs font-medium rounded border border-slate-200">
                                {template.category}
                            </span>
                        )}
                        {template.usageCount > 0 && (
                            <span className="px-2 py-1 bg-green-50 text-green-700 text-xs font-medium rounded border border-green-100 flex items-center gap-1">
                                <HiChartBar size={12} /> Used {template.usageCount} times
                            </span>
                        )}
                    </div>
                    <button
                        onClick={onInsert}
                        className="w-full py-2.5 bg-slate-900 text-white text-sm font-bold rounded-lg hover:bg-slate-800 transition-colors shadow-sm"
                    >
                        Insert This Template
                    </button>
                </div>
            </div>
        );
    }
}

export default TemplatePreviewPanel;
