import React, { useState } from 'react';
import { Calendar, Loader2, Send, Clock, ChevronUp, Save, AlertTriangle } from 'lucide-react';
import { format, addMinutes, isValid } from 'date-fns';

const ComposerFooter = ({
    onClose,
    onPost,
    onSaveDraft,
    isSubmitting,
    scheduleDate,
    onScheduleDateChange,
    isEditMode = false,
    isReel = false, 
    hasContent = false,
    validationWarning = null 
}) => {
    const [showSchedulePopover, setShowSchedulePopover] = useState(false);

    
    const minDate = addMinutes(new Date(), 15);
    const minDateString = minDate.toISOString().slice(0, 16);

    const handlePostClick = () => {
        if (!hasContent) return;
        onPost();
    };

    const getButtonText = () => {
        if (isSubmitting) return 'Processing...';
        if (isEditMode) return scheduleDate ? 'Update Schedule' : 'Update Post';
        return scheduleDate ? 'Schedule Post' : 'Post Now';
    };

    return (
        <div className="h-20 bg-white border-t border-slate-200 px-6 flex items-center justify-between shrink-0 z-50 relative">
            {}
            {!isReel && (
                <div className="relative">
                    <button
                        onClick={() => setShowSchedulePopover(!showSchedulePopover)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${scheduleDate
                            ? 'bg-blue-50 text-blue-600 border border-blue-200'
                            : 'text-slate-600 hover:bg-slate-100 border border-transparent'
                            }`}
                    >
                        <Calendar size={18} />
                        <span>
                            {scheduleDate && isValid(new Date(scheduleDate))
                                ? format(new Date(scheduleDate), 'MMM d, yyyy h:mm a')
                                : 'Schedule for later'}
                        </span>
                        <ChevronUp size={16} className={`transition-transform ${showSchedulePopover ? 'rotate-180' : ''}`} />
                    </button>

                    {showSchedulePopover && (
                        <div className="absolute bottom-full left-0 mb-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 p-4 animate-in fade-in zoom-in-95 duration-200">
                            <h4 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                                <Clock size={16} className="text-blue-600" />
                                Schedule Publication
                            </h4>
                            <div className="space-y-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
                                        Date & Time
                                    </label>
                                    <input
                                        type="datetime-local"
                                        min={minDateString}
                                        value={scheduleDate || ''}
                                        onChange={(e) => onScheduleDateChange(e.target.value)}
                                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                                    />
                                </div>
                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        onClick={() => {
                                            onScheduleDateChange('');
                                            setShowSchedulePopover(false);
                                        }}
                                        className="px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
                                    >
                                        Clear
                                    </button>
                                    <button
                                        onClick={() => setShowSchedulePopover(false)}
                                        className="px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors shadow-sm"
                                    >
                                        Done
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {}
            {validationWarning && (
                <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 text-sm">
                    <AlertTriangle size={16} className="flex-shrink-0" />
                    <span>{validationWarning}</span>
                </div>
            )}

            {}
            <div className="flex items-center gap-3">
                {}
                {onSaveDraft && !isReel && (
                    <button
                        onClick={onSaveDraft}
                        disabled={isSubmitting || !hasContent}
                        className="flex items-center gap-2 px-4 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors text-sm border border-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Save size={16} />
                        <span>Save Draft</span>
                    </button>
                )}
                {}
                {!isReel && (
                    <button
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="px-5 py-2.5 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl transition-colors text-sm"
                    >
                        Cancel
                    </button>
                )}
                <button
                    onClick={handlePostClick}
                    disabled={isSubmitting || !hasContent}
                    className={`
                        px-6 py-2.5 rounded-xl font-bold text-sm text-white shadow-md shadow-blue-500/20 
                        flex items-center gap-2 transition-all duration-200
                        ${isSubmitting || !hasContent
                            ? 'bg-slate-300 cursor-not-allowed transform-none shadow-none'
                            : 'bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 hover:-translate-y-0.5 hover:shadow-lg'
                        }
                    `}
                >
                    {isSubmitting ? (
                        <>
                            <Loader2 size={18} className="animate-spin" />
                            <span>Processing...</span>
                        </>
                    ) : (
                        <>
                            <Send size={18} />
                            <span>{getButtonText()}</span>
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};

export default ComposerFooter;