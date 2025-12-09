import React, { useState } from 'react';
import { Calendar, Clock, X } from 'lucide-react';
const ReelItemSchedulePopup = ({ isOpen, onClose, onApply, initialDate, initialStatus }) => {
    const [activeTab, setActiveTab] = useState(() => {
        if (initialStatus === 'DRAFT') return 'draft';
        if (initialStatus === 'SCHEDULED' && initialDate) return 'schedule';
        return 'publish_now';
    });
    const [date, setDate] = useState(() => {
        if (initialStatus === 'SCHEDULED' && initialDate) {
            return new Date(initialDate).toISOString().split('T')[0];
        }
        return new Date().toISOString().split('T')[0];
    });
    const [time, setTime] = useState(() => {
        if (initialStatus === 'SCHEDULED' && initialDate) {
            return new Date(initialDate).toTimeString().slice(0, 5);
        }
        return new Date().toTimeString().slice(0, 5);
    });
    if (!isOpen) return null;
    const handleUpdate = () => {
        if (activeTab === 'publish_now') {
            onApply({ status: 'PUBLISH_NOW', scheduledTime: null });
        } else if (activeTab === 'draft') {
            onApply({ status: 'DRAFT', scheduledTime: null });
        } else {
            
            if (!date || !time) return; 
            const scheduleDateTime = new Date(`${date}T${time}`).getTime();
            onApply({ status: 'SCHEDULED', scheduledTime: scheduleDateTime });
        }
        onClose();
    };
    return (
        <div
            className="absolute top-full left-0 mt-2 z-50 w-[400px] bg-white rounded-lg shadow-xl border border-slate-200 font-sans animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
        >
            <div className="p-4 space-y-4">
                {}
                <div className="flex border border-slate-200 rounded-md overflow-hidden">
                    <button
                        onClick={() => setActiveTab('publish_now')}
                        className={`flex-1 py-2 text-sm font-medium transition-colors ${activeTab === 'publish_now' ? 'bg-white text-blue-600 shadow-sm' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
                    >
                        Publish now
                    </button>
                    <button
                        onClick={() => setActiveTab('schedule')}
                        className={`flex-1 py-2 text-sm font-medium transition-colors border-l border-r border-slate-200 ${activeTab === 'schedule' ? 'bg-white text-blue-600 shadow-sm' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
                    >
                        Schedule
                    </button>
                    <button
                        onClick={() => setActiveTab('draft')}
                        className={`flex-1 py-2 text-sm font-medium transition-colors ${activeTab === 'draft' ? 'bg-white text-blue-600 shadow-sm' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
                    >
                        Save as draft
                    </button>
                </div>
                {}
                <div className="min-h-[100px] flex flex-col justify-center">
                    {activeTab === 'publish_now' && (
                        <p className="text-sm text-slate-600 text-center">
                            This reel will be published immediately when you click Post.
                        </p>
                    )}
                    {activeTab === 'draft' && (
                        <p className="text-sm text-slate-600 text-center">
                            This reel will be saved as a draft.
                        </p>
                    )}
                    {activeTab === 'schedule' && (
                        <div className="flex gap-3">
                            <div className="flex-1 relative">
                                <Calendar size={16} className="absolute left-3 top-2.5 text-slate-500" />
                                <input
                                    type="date"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            <div className="flex-1 relative">
                                <Clock size={16} className="absolute left-3 top-2.5 text-slate-500" />
                                <input
                                    type="time"
                                    value={time}
                                    onChange={(e) => setTime(e.target.value)}
                                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>
                    )}
                </div>
                {}
                <div className="flex justify-end pt-2 border-t border-slate-100">
                    <button
                        onClick={handleUpdate}
                        className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors shadow-sm"
                    >
                        Update
                    </button>
                </div>
            </div>
        </div>
    );
};
export default ReelItemSchedulePopup;