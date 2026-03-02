import React, { Component } from "react";
import { HiXMark, HiCalendar as CalendarIcon, HiClock } from "react-icons/hi2";

class EditDateModal extends Component {
  render() {
    const {
      isOpen,
      onClose,
      date = "Dec 4, 2025",
      time = "7:34 AM",
    } = this.props;

    if (!isOpen) return null;

    return (
      <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/20 backdrop-blur-[1px]">
        <div className="bg-white rounded-lg shadow-2xl w-[400px] overflow-hidden animate-in fade-in zoom-in-95 duration-200 font-sans">
          <div className="relative border-b border-slate-300 py-3 text-center">
            <h3 className="font-bold text-lg text-slate-900">Edit Date</h3>
            <button
              onClick={onClose}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-100 rounded-full transition-colors"
            >
              <HiXMark size={20} className="text-slate-500" />
            </button>
          </div>
          <div className="p-4">
            <p className="text-sm text-slate-700 mb-3 font-medium">
              Where should this go on your timeline?
            </p>

            <div className="border border-slate-300 rounded-lg overflow-hidden mb-4">
              <div className="flex items-center border-b border-slate-300 p-3 hover:bg-slate-50 transition-colors cursor-pointer">
                <div className="mr-3 text-slate-500">
                  <CalendarIcon size={20} />
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-semibold">
                    Date
                  </div>
                  <div className="text-sm text-slate-900 font-medium">
                    {date}
                  </div>
                </div>
              </div>
              <div className="flex items-center p-3 hover:bg-slate-50 transition-colors cursor-pointer">
                <div className="mr-3 text-slate-500">
                  <HiClock size={20} />
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-semibold">
                    Time
                  </div>
                  <div className="text-sm text-slate-900 font-medium">
                    {time}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={onClose}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={onClose}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default EditDateModal;
