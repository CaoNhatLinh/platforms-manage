import { Component } from "react";

import {
  HiArrowPath,
  HiCalendar,
  HiExclamationTriangle,
} from "react-icons/hi2";

import ModalWrapper, { MODAL_Z } from "../../../shared/ui/ModalWrapper";

class RescheduleModal extends Component {
  constructor(props) {
    super(props);

    let initialDate = "";
    let initialTime = "";

    if (props.post?.scheduledTime) {
      const currentTime = new Date(props.post.scheduledTime);
      initialDate = currentTime.toISOString().split("T")[0];
      initialTime = currentTime.toTimeString().slice(0, 5);
    }

    this.state = {
      date: initialDate,
      time: initialTime,
      error: "",
    };
  }

  handleSubmit = () => {
    const { date, time } = this.state;
    const { onConfirm } = this.props;

    if (!date || !time) {
      this.setState({ error: "Vui lòng chọn ngày và giờ" });
      return;
    }

    const newTime = new Date(`${date}T${time}`);
    if (newTime <= new Date()) {
      this.setState({ error: "Thời gian phải trong tương lai" });
      return;
    }

    this.setState({ error: "" });
    onConfirm?.(newTime);
  };

  handleDateChange = (e) => this.setState({ date: e.target.value });

  handleTimeChange = (e) => this.setState({ time: e.target.value });

  renderTitle() {
    return (
      <div className="flex items-center gap-2">
        <HiCalendar className="w-5 h-5 text-indigo-500" />
        <span>Reschedule Post</span>
      </div>
    );
  }

  render() {
    const { isOpen, post, onClose, isLoading = false } = this.props;
    const { date, time, error } = this.state;

    if (!isOpen) return null;

    const hasGroupId = !!post?.groupId;
    const minDate = new Date().toISOString().split("T")[0];

    return (
      <ModalWrapper
        isOpen={isOpen}
        onClose={onClose}
        zIndex={MODAL_Z.HIGH}
        size="md"
        backdrop="blur"
        title={this.renderTitle()}
        closeOnBackdrop={false}
      >
        <div className="p-6">
            {hasGroupId && (
              <div className="mb-6 p-3 bg-amber-50 border border-amber-200 flex items-start gap-2">
                <HiExclamationTriangle className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
                <div className="text-xs text-amber-700 font-semibold">
                  <span className="font-semibold">Grouped Post:</span>{" "}
                  Rescheduling will detach this post from future group updates.
                </div>
              </div>
            )}

            {error && (
              <div className="mb-6 p-3 bg-red-50 border border-red-200 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-500">
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={this.handleDateChange}
                  min={minDate}
                  className="w-full px-3 py-2 border border-slate-200 text-sm font-medium focus:border-black outline-none transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-500">
                  Time
                </label>
                <input
                  type="time"
                  value={time}
                  onChange={this.handleTimeChange}
                  className="w-full px-3 py-2 border border-slate-200 text-sm font-medium focus:border-black outline-none transition-all"
                />
              </div>
            </div>

            <div className="mb-6 flex items-start gap-2 px-3 py-2 bg-indigo-50 border border-indigo-200">
              <HiCalendar className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
              <p className="text-sm font-medium text-indigo-700">
                Setting a new schedule will update the publication queue.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
              <button
                onClick={onClose}
                disabled={isLoading}
                className="px-4 py-2 text-sm font-medium text-slate-500 hover:text-slate-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={this.handleSubmit}
                disabled={isLoading || !date || !time}
                className="px-6 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg disabled:opacity-50 flex items-center gap-2 hover:bg-slate-800 transition-all active:scale-95"
              >
                {isLoading && (
                  <HiArrowPath className="w-3.5 h-3.5 animate-spin" />
                )}
                Update Schedule
              </button>
            </div>
          </div>
      </ModalWrapper>
    );
  }
}

export default RescheduleModal;
