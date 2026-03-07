import React, { Component } from "react";

import { HiCalendar, HiClock } from "react-icons/hi2";

import { cn } from "../../../../utils/uiUtils";

const DEFAULT_TIME = "12:00";

class ReelItemSchedulePopup extends Component {
  constructor(props) {
    super(props);
    this.state = {
      activeTab: "schedule",
      date: new Date().toISOString().split("T")[0],
      time: DEFAULT_TIME,
    };
  }

  handleStopPropagation = (e) => {
    e.stopPropagation();
  };

  handleTabChange = (tab) => {
    this.setState({ activeTab: tab });
  };

  handleDateChange = (e) => {
    this.setState({ date: e.target.value });
  };

  handleTimeChange = (e) => {
    this.setState({ time: e.target.value });
  };

  handleTabClick = (e) => {
    const tab = e.currentTarget.dataset.tab;
    this.handleTabChange(tab);
  };

  handleUpdate = (e) => {
    e.stopPropagation();
    const { onApply, onClose } = this.props;
    const { activeTab, date, time } = this.state;
    onApply({ mode: activeTab, date, time });
    onClose();
  };

  render() {
    const { isOpen } = this.props;
    const { activeTab, date, time } = this.state;

    if (!isOpen) return null;

    return (
      <div
        className="absolute top-full left-0 mt-2 z-50 w-96 bg-surface rounded-md shadow-xl border border-border font-sans animate-in fade-in zoom-in-95 duration-200"
        onClick={this.handleStopPropagation}
      >
        <div className="p-4 space-y-4">
          <div className="flex border border-border rounded-md overflow-hidden bg-background p-1 gap-1">
            <button
              onClick={this.handleTabClick}
              data-tab="publish_now"
              className={cn(
                "flex-1 py-1.5 text-xs font-semibold rounded-md transition-all",
                activeTab === "publish_now"
                  ? "bg-surface text-primary shadow-sm"
                  : "text-text-secondary hover:text-text-main hover:bg-surface/50",
              )}
            >
              Publish now
            </button>
            <button
              onClick={this.handleTabClick}
              data-tab="schedule"
              className={cn(
                "flex-1 py-1.5 text-xs font-semibold rounded-md transition-all",
                activeTab === "schedule"
                  ? "bg-surface text-primary shadow-sm"
                  : "text-text-secondary hover:text-text-main hover:bg-surface/50",
              )}
            >
              Schedule
            </button>
            <button
              onClick={this.handleTabClick}
              data-tab="draft"
              className={cn(
                "flex-1 py-1.5 text-xs font-semibold rounded-md transition-all",
                activeTab === "draft"
                  ? "bg-surface text-primary shadow-sm"
                  : "text-text-secondary hover:text-text-main hover:bg-surface/50",
              )}
            >
              Save as draft
            </button>
          </div>
          <div className="min-h-24 flex flex-col justify-center">
            {activeTab === "publish_now" && (
              <p className="text-sm text-text-secondary text-center">
                This reel will be published immediately when you click Post.
              </p>
            )}
            {activeTab === "draft" && (
              <p className="text-sm text-text-secondary text-center">
                This reel will be saved as a draft.
              </p>
            )}
            {activeTab === "schedule" && (
              <div className="flex gap-3">
                <div className="flex-1 relative">
                  <HiCalendar
                    size={16}
                    className="absolute left-3 top-2.5 text-text-muted"
                  />
                  <input
                    type="date"
                    value={date}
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
                    value={time}
                    onChange={this.handleTimeChange}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-text-main"
                  />
                </div>
              </div>
            )}
          </div>
          <div className="flex justify-end pt-3 border-t border-border">
            <button
              onClick={this.handleUpdate}
              className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-sm font-bold rounded-md transition-colors shadow-sm"
            >
              Update
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default ReelItemSchedulePopup;
