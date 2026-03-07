import { Component } from "react";

import { HiCalendar, HiChevronDown, HiClock } from "react-icons/hi2";

import { cn } from "../../../../utils/uiUtils";

class ReelSchedulingPopup extends Component {
  constructor(props) {
    super(props);
    this.state = {
      mode: "one_per_day",
      startDate: new Date().toISOString().split("T")[0],
      startTime: "12:00",
    };
  }

  handleModeChange = (mode) => {
    this.setState({ mode });
  };

  handleDateChange = (e) => {
    this.setState({ startDate: e.target.value });
  };

  handleTimeChange = (e) => {
    this.setState({ startTime: e.target.value });
  };

  handleApply = (e) => {
    e.stopPropagation();
    const { onApply, onClose } = this.props;
    const { mode, startDate, startTime } = this.state;
    onApply({ mode, startDate, startTime });
    onClose();
  };

  handleStopPropagation = (e) => {
    e.stopPropagation();
  };

  handleModeRadioChange = (e) => {
    const mode = e.currentTarget.dataset.mode;
    this.handleModeChange(mode);
  };

  render() {
    const { isOpen } = this.props;
    const { mode, startDate, startTime } = this.state;

    if (!isOpen) return null;

    return (
      <div
        className="absolute top-12 left-4 z-50 w-[37.5rem] bg-surface rounded-lg shadow-xl border border-border font-sans animate-in fade-in zoom-in-95 duration-200 overflow-hidden"
        onClick={this.handleStopPropagation}
      >
        <div className="flex border-b border-border bg-background/50">
          <button className="flex items-center gap-2 px-4 py-3 text-sm font-semibold text-text-main border-b-2 border-primary bg-surface/50">
            Group scheduling options <HiChevronDown size={14} />
          </button>
          <button className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-text-muted hover:bg-secondary/10 hover:text-text-main transition-colors">
            Add to playlist <HiChevronDown size={14} />
          </button>
          <button className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-text-muted hover:bg-secondary/10 hover:text-text-main transition-colors">
            Add custom labels <HiChevronDown size={14} />
          </button>
        </div>
        <div className="flex h-64 bg-surface">
          <div className="w-1/3 border-r border-border p-4 space-y-3 bg-secondary/5">
            <label className="flex items-center gap-3 cursor-pointer group hover:bg-secondary/10 p-2 rounded-md transition-colors -mx-2">
              <input
                type="radio"
                name="schedule_mode"
                checked={mode === "draft"}
                data-mode="draft"
                onChange={this.handleModeRadioChange}
                className="w-4 h-4 text-primary border-border focus:ring-primary"
              />
              <span className="text-sm text-text-secondary group-hover:text-text-main font-medium">
                Save as draft
              </span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer group hover:bg-secondary/10 p-2 rounded-md transition-colors -mx-2">
              <input
                type="radio"
                name="schedule_mode"
                checked={mode === "one_per_day"}
                data-mode="one_per_day"
                onChange={this.handleModeRadioChange}
                className="w-4 h-4 text-primary border-border focus:ring-primary"
              />
              <span className="text-sm text-text-secondary group-hover:text-text-main font-medium">
                One post per day
              </span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer group hover:bg-secondary/10 p-2 rounded-md transition-colors -mx-2">
              <input
                type="radio"
                name="schedule_mode"
                checked={mode === "two_per_day"}
                data-mode="two_per_day"
                onChange={this.handleModeRadioChange}
                className="w-4 h-4 text-primary border-border focus:ring-primary"
              />
              <span className="text-sm text-text-secondary group-hover:text-text-main font-medium">
                Two posts per day
              </span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer group hover:bg-secondary/10 p-2 rounded-md transition-colors -mx-2">
              <input
                type="radio"
                name="schedule_mode"
                checked={mode === "one_per_week"}
                data-mode="one_per_week"
                onChange={this.handleModeRadioChange}
                className="w-4 h-4 text-primary border-border focus:ring-primary"
              />
              <span className="text-sm text-text-secondary group-hover:text-text-main font-medium">
                One post per week
              </span>
            </label>
          </div>
          <div className="w-2/3 p-6 flex flex-col justify-between">
            <div>
              <h4 className="text-sm font-bold text-text-main mb-4">
                Select the time and date of your first post
              </h4>
              <div className="flex gap-3">
                <div className="flex-1 relative">
                  <HiCalendar
                    size={16}
                    className="absolute left-3 top-2.5 text-text-muted"
                  />
                  <input
                    type="date"
                    value={startDate}
                    onChange={this.handleDateChange}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-text-main"
                  />
                </div>
                <div className="flex-1 relative">
                  <HiClock
                    size={16}
                    className="absolute left-3 top-2.5 text-text-muted"
                  />
                  <input
                    type="time"
                    value={startTime}
                    onChange={this.handleTimeChange}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-text-main"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end pt-4 border-t border-border mt-4">
              <button
                onClick={this.handleApply}
                className={cn(
                  "px-4 py-2 text-white text-sm font-bold rounded-md transition-all shadow-sm",
                  "bg-primary hover:bg-primary-hover hover:shadow-md hover:-translate-y-0.5",
                )}
              >
                Update
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default ReelSchedulingPopup;
