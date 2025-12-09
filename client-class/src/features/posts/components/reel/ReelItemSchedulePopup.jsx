import React, { useState } from 'react';
import { Calendar, Clock, ChevronDown } from 'lucide-react';
const ReelSchedulingPopup = ({ isOpen, onClose, onApply }) => {
    const [mode, setMode] = useState('one_per_day'); 
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [startTime, setStartTime] = useState('12:00');
    if (!isOpen) return null;
    return (
        <div className="absolute top-12 left-4 z-50 w-[600px] bg-white rounded-lg shadow-xl border border-slate-200 font-sans animate-in fade-in zoom-in-95 duration-200">
            {}
            <div className="flex border-b border-slate-200">
                <button className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-slate-800 border-b-2 border-slate-800 bg-slate-50">
                    Group scheduling options <ChevronDown size={14} />
                </button>
                <button className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
                    Add to playlist <ChevronDown size={14} />
                </button>
                <button className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
                    Add custom labels <ChevronDown size={14} />
                </button>
            </div>
            <div className="flex h-[250px]">
                {}
                <div className="w-1/3 border-r border-slate-200 p-4 space-y-3">
                    <label className="flex items-center gap-3 cursor-pointer group">
                        <input
                            type="radio"
                            name="schedule_mode"
                            checked={mode === 'draft'}
                            onChange={() => setMode('draft')}
                            className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm text-slate-700 group-hover:text-slate-900">Save as draft</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer group">
                        <input
                            type="radio"
                            name="schedule_mode"
                            checked={mode === 'one_per_day'}
                            onChange={() => setMode('one_per_day')}
                            className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm text-slate-700 group-hover:text-slate-900">One post per day</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer group">
                        <input
                            type="radio"
                            name="schedule_mode"
                            checked={mode === 'two_per_day'}
                            onChange={() => setMode('two_per_day')}
                            className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm text-slate-700 group-hover:text-slate-900">Two posts per day</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer group">
                        <input
                            type="radio"
                            name="schedule_mode"
                            checked={mode === 'one_per_week'}
                            onChange={() => setMode('one_per_week')}
                            className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm text-slate-700 group-hover:text-slate-900">One post per week</span>
                    </label>
                </div>
                {}
                <div className="w-2/3 p-6 flex flex-col justify-between">
                    <div>
                        <h4 className="text-sm font-medium text-slate-700 mb-4">
                            Select the time and date of your first post
                        </h4>
                        <div className="flex gap-3">
                            <div className="flex-1 relative">
                                <Calendar size={16} className="absolute left-3 top-2.5 text-slate-500" />
                                <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            <div className="flex-1 relative">
                                <Clock size={16} className="absolute left-3 top-2.5 text-slate-500" />
                                <input
                                    type="time"
                                    value={startTime}
                                    onChange={(e) => setStartTime(e.target.value)}
                                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>
                    </div>
                    <div className="flex justify-end pt-4">
                        <button
                             onClick={(e) => {
                                 e.stopPropagation();
                                 onApply({ mode, startDate, startTime });
                                 onClose();
                             }}
                            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors shadow-sm"
                        >
                            Update
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
export default ReelSchedulingPopup;