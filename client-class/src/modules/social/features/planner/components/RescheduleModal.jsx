import React from "react";
import {
  HiCalendar,
  HiXMark,
  HiArrowPath,
  HiExclamationTriangle,
} from "react-icons/hi2";
import { toast } from "react-hot-toast";

export const RescheduleModal = ({
  isOpen,
  onClose,
  displayPost,
  onReschedule,
  loading,
}) => {
  // Use key to reset component when displayPost changes
  const key = displayPost?.id || "default";

  return (
    <RescheduleModalContent
      key={key}
      isOpen={isOpen}
      onClose={onClose}
      displayPost={displayPost}
      onReschedule={onReschedule}
      loading={loading}
    />
  );
};

class RescheduleModalContent extends React.Component {
  constructor(props) {
    super(props);

    const { displayPost } = props;
    const currentTime = displayPost?.scheduledTime
      ? new Date(displayPost.scheduledTime)
      : new Date();

    this.state = {
      rescheduleDate: currentTime.toISOString().split("T")[0],
      rescheduleTime: currentTime.toTimeString().slice(0, 5),
    };
  }

  handleDateChange = (e) => {
    this.setState({ rescheduleDate: e.target.value });
  };

  handleTimeChange = (e) => {
    this.setState({ rescheduleTime: e.target.value });
  };

  handleConfirm = () => {
    const { rescheduleDate, rescheduleTime } = this.state;
    const { onReschedule } = this.props;

    if (!rescheduleDate || !rescheduleTime) {
      toast.error("Please select date and time");
      return;
    }
    const newScheduledTime = new Date(`${rescheduleDate}T${rescheduleTime}`);
    if (newScheduledTime <= new Date()) {
      toast.error("Schedule time must be in the future");
      return;
    }
    onReschedule(newScheduledTime);
  };

  render() {
    const { isOpen, onClose, displayPost, loading } = this.props;
    const { rescheduleDate, rescheduleTime } = this.state;

    if (!isOpen) return null;

    const hasGroupId = !!displayPost?.groupId;

    return (
      <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/20 backdrop-blur-[1px]">
        <div className="bg-white rounded-xl shadow-2xl w-[420px] overflow-hidden animate-in fade-in zoom-in-95 duration-200 font-sans ring-1 ring-black/5">
          <div className="relative border-b border-slate-100 py-4 text-center bg-slate-50">
            <div className="flex items-center justify-center gap-2">
              <HiCalendar size={22} className="text-blue-600" />
              <h3 className="font-bold text-lg text-slate-900">
                Reschedule Post
              </h3>
            </div>
            <button
              onClick={onClose}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 hover:bg-white/50 rounded-full transition-colors"
            >
              <HiXMark size={20} className="text-slate-500" />
            </button>
          </div>
          <div className="p-5">
            {hasGroupId && (
              <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-md flex items-start gap-2">
                <HiExclamationTriangle className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-amber-700">
                  <span className="font-semibold">Grouped Post:</span>{" "}
                  Rescheduling will detach this post from future group updates.
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Date
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={rescheduleDate}
                    onChange={this.handleDateChange}
                    min={new Date().toISOString().split("T")[0]}
                    className="w-full px-4 py-3 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Time
                </label>
                <input
                  type="time"
                  value={rescheduleTime}
                  onChange={this.handleTimeChange}
                  className="w-full px-4 py-3 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-100">
              <button
                onClick={onClose}
                disabled={loading}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-md text-sm transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={this.handleConfirm}
                disabled={loading || !rescheduleDate || !rescheduleTime}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-md text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loading && <HiArrowPath className="w-4 h-4 animate-spin" />}
                Reschedule
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
}
