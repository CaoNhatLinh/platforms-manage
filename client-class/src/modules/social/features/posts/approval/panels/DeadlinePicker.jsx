import React, { Component, createRef } from "react";

import {
  HiBell,
  HiCalendar,
  HiChevronDown,
  HiClock,
  HiExclamationTriangle,
  HiXMark,
} from "react-icons/hi2";

import { MS_PER_HOUR, MS_PER_MINUTE } from "../../../../constants/time";

const HOURS_PER_DAY = 24;
const CRITICAL_THRESHOLD_HOURS = 2;
const WARNING_THRESHOLD_HOURS = 8;
const LONG_DURATION_HOURS = 48;
const DEFAULT_TIME = "23:59";

const QUICK_PRESETS = [
  { label: "1 hour", hours: 1 },
  { label: "4 hours", hours: 4 },
  { label: "24 hours", hours: 24 },
  { label: "48 hours", hours: 48 },
  { label: "1 week", hours: 168 },
];

const URGENCY_CONFIG = {
  overdue: {
    label: "Overdue",
    color: "text-rose-600",
    bg: "bg-rose-50",
    border: "border-rose-200",
    icon: HiExclamationTriangle,
  },
  critical: {
    label: "Critical",
    color: "text-orange-600",
    bg: "bg-orange-50",
    border: "border-orange-200",
    icon: HiExclamationTriangle,
  },
  warning: {
    label: "Due soon",
    color: "text-amber-600",
    bg: "bg-amber-50",
    border: "border-amber-200",
    icon: HiClock,
  },
  normal: {
    label: "On track",
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    icon: HiClock,
  },
};

const getUrgencyLevel = (deadline) => {
  if (!deadline) return null;
  const hoursRemaining = (new Date(deadline) - new Date()) / MS_PER_HOUR;

  if (hoursRemaining <= 0) return "overdue";
  if (hoursRemaining <= CRITICAL_THRESHOLD_HOURS) return "critical";
  if (hoursRemaining <= WARNING_THRESHOLD_HOURS) return "warning";
  return "normal";
};

class DeadlinePicker extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isOpen: props.inline || false,
      customDate: "",
      customTime: "",
      showCustomPicker: false,
      reminderEnabled: true,
    };
    this.pickerRef = createRef();
  }

  componentDidMount() {
    document.addEventListener("mousedown", this.handleClickOutside);
  }

  componentWillUnmount() {
    document.removeEventListener("mousedown", this.handleClickOutside);
  }

  handleClickOutside = (e) => {
    if (this.pickerRef.current && !this.pickerRef.current.contains(e.target)) {
      this.setState({ isOpen: false, showCustomPicker: false });
      if (this.props.inline && this.props.onCancel) {
        this.props.onCancel();
      }
    }
  };

  getUrgencyLevel = (deadline) => getUrgencyLevel(deadline);

  getTimeRemaining = (deadline) => {
    if (!deadline) return null;
    const diff = new Date(deadline) - new Date();

    if (diff <= 0) {
      const hours = Math.floor(Math.abs(diff) / MS_PER_HOUR);
      if (hours > HOURS_PER_DAY) return `${Math.floor(hours / HOURS_PER_DAY)}d overdue`;
      return `${hours}h overdue`;
    }

    const hours = Math.floor(diff / MS_PER_HOUR);
    const minutes = Math.floor((diff % MS_PER_HOUR) / MS_PER_MINUTE);

    if (hours > LONG_DURATION_HOURS) return `${Math.floor(hours / HOURS_PER_DAY)} days left`;
    if (hours > 0) return `${hours}h ${minutes}m left`;
    return `${minutes}m left`;
  };

  handlePresetClick = (hours) => {
    const deadline = new Date(Date.now() + hours * MS_PER_HOUR);
    this.selectDeadline(deadline);
  };

  handlePresetClickFromData = (e) => {
    const hours = Number(e.currentTarget.dataset.hours);
    if (!isNaN(hours)) this.handlePresetClick(hours);
  };

  handleShowCustomPicker = () => {
    this.setState({ showCustomPicker: true });
  };

  handleHideCustomPicker = () => {
    this.setState({ showCustomPicker: false });
  };

  handleCustomDateChange = (e) => {
    this.setState({ customDate: e.target.value });
  };

  handleCustomTimeChange = (e) => {
    this.setState({ customTime: e.target.value });
  };

  handleReminderChange = (e) => {
    this.setState({ reminderEnabled: e.target.checked });
  };

  toggleOpen = () => {
    this.setState((prev) => ({ isOpen: !prev.isOpen }));
  };

  handleCustomSubmit = () => {
    const { customDate, customTime } = this.state;
    if (!customDate) return;

    const time = customTime || DEFAULT_TIME;
    const deadline = new Date(`${customDate}T${time}`);
    this.selectDeadline(deadline);
  };

  selectDeadline = (deadline) => {
    const { onSelect } = this.props;
    const { reminderEnabled } = this.state;
    if (onSelect) {
      onSelect(deadline, { reminderEnabled });
    }
    this.setState({
      isOpen: false,
      showCustomPicker: false,
      customDate: "",
      customTime: "",
    });
  };

  handleClear = () => {
    this.props.onClear?.();
    this.props.onRemove?.();
    this.setState({ isOpen: false });
  };

  formatDeadline = (deadline) => {
    if (!deadline) return "Set deadline";
    const date = new Date(deadline);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const timeStr = date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    if (date.toDateString() === today.toDateString()) {
      return `Today at ${timeStr}`;
    }
    if (date.toDateString() === tomorrow.toDateString()) {
      return `Tomorrow at ${timeStr}`;
    }
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  render() {
    const {
      deadline,
      disabled = false,
      compact = false,
      direction = "down",
      inline = false,
    } = this.props;
    const {
      isOpen,
      showCustomPicker,
      customDate,
      customTime,
      reminderEnabled,
    } = this.state;

    const urgency = this.getUrgencyLevel(deadline);
    const urgencyConfig = urgency ? URGENCY_CONFIG[urgency] : null;
    const timeRemaining = this.getTimeRemaining(deadline);

    const minDate = new Date().toISOString().split("T")[0];

    const pickerContent = (
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-72 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">
              Set Deadline
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              When should this be reviewed by?
            </p>
          </div>
          {(deadline || this.props.onRemove) && (
            <button
              onClick={this.handleClear}
              className="p-1.5 rounded-md hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors"
              title="Clear deadline"
            >
              <HiXMark className="w-4 h-4" />
            </button>
          )}
        </div>

        {deadline && urgencyConfig && (
          <div
            className={`px-4 py-2.5 ${urgencyConfig.bg} border-b ${urgencyConfig.border}`}
          >
            <div className="flex items-center gap-2">
              <urgencyConfig.icon
                className={`w-4 h-4 ${urgencyConfig.color}`}
              />
              <span className={`text-sm font-medium ${urgencyConfig.color}`}>
                {urgencyConfig.label}
              </span>
              <span className={`text-xs ${urgencyConfig.color} opacity-75`}>
                - {timeRemaining}
              </span>
            </div>
          </div>
        )}

        {!showCustomPicker ? (
          <>
            <div className="p-3 space-y-1">
              <p className="text-xs text-slate-500 font-medium mb-2">
                Quick options
              </p>
              <div className="grid grid-cols-2 gap-2">
                {QUICK_PRESETS.map(({ label, hours }) => (
                  <button
                    key={hours}
                    data-hours={hours}
                    onClick={this.handlePresetClickFromData}
                    className="px-3 py-2 text-sm font-medium rounded-lg bg-slate-100 hover:bg-indigo-100 hover:text-indigo-700 text-slate-700 transition-colors"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="px-3 pb-3">
              <button
                onClick={this.handleShowCustomPicker}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border-2 border-dashed border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-600 transition-colors"
              >
                <HiCalendar className="w-4 h-4" />
                Custom date & time
              </button>
            </div>
          </>
        ) : (
          <div className="p-3 space-y-3">
            <button
              onClick={this.handleHideCustomPicker}
              className="text-xs text-indigo-600 hover:text-indigo-700 font-medium"
            >
              ← Back to quick options
            </button>

            <div className="space-y-2">
              <label className="text-xs text-slate-600 font-medium">Date</label>
              <input
                type="date"
                value={customDate}
                min={minDate}
                onChange={this.handleCustomDateChange}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs text-slate-600 font-medium">
                Time (optional)
              </label>
              <input
                type="time"
                value={customTime}
                onChange={this.handleCustomTimeChange}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <button
              onClick={this.handleCustomSubmit}
              disabled={!customDate}
              className="w-full px-3 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Set deadline
            </button>
          </div>
        )}

        <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/50">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={reminderEnabled}
              onChange={this.handleReminderChange}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
            />
            <div className="flex items-center gap-2">
              <HiBell className="w-4 h-4 text-slate-400" />
              <span className="text-sm text-slate-600">
                Send reminder before deadline
              </span>
            </div>
          </label>
        </div>
      </div>
    );

    if (inline) {
      return (
        <div
          ref={this.pickerRef}
          className={`absolute left-0 z-50 animate-in fade-in duration-150 ${
            direction === "up"
              ? "bottom-full mb-2 slide-in-from-bottom-2"
              : "top-full mt-2 slide-in-from-top-2"
          }`}
        >
          {pickerContent}
        </div>
      );
    }

    return (
      <div className="relative" ref={this.pickerRef}>
        <button
          onClick={this.toggleOpen}
          disabled={disabled}
          className={`
                        flex items-center gap-2 rounded-lg transition-all duration-150
                        ${compact ? "px-2 py-1.5 text-xs" : "px-3 py-2 text-sm"}
                        ${disabled ? "opacity-50 cursor-not-allowed" : ""}
                        ${
                          deadline
                            ? urgencyConfig
                              ? `${urgencyConfig.bg} ${urgencyConfig.color} ${urgencyConfig.border} border`
                              : "bg-slate-100 text-slate-700 border border-slate-200"
                            : "bg-slate-100 text-slate-500 hover:bg-slate-200 border border-transparent"
                        }
                    `}
        >
          {urgencyConfig ? (
            <urgencyConfig.icon className="w-4 h-4" />
          ) : (
            <HiClock className="w-4 h-4" />
          )}
          <span className="font-medium">{this.formatDeadline(deadline)}</span>
          {!compact && timeRemaining && (
            <span className="text-xs opacity-75">({timeRemaining})</span>
          )}
          <HiChevronDown className="w-4 h-4 opacity-50" />
        </button>

        {isOpen && (
          <div
            className={`absolute left-0 z-50 animate-in fade-in duration-150 ${
              direction === "up"
                ? "bottom-full mb-2 slide-in-from-bottom-2"
                : "top-full mt-2 slide-in-from-top-2"
            }`}
          >
            {pickerContent}
          </div>
        )}
      </div>
    );
  }
}

export class DeadlineDisplay extends Component {
  getTimeRemaining = (deadline) => {
    if (!deadline) return null;
    const diff = new Date(deadline) - new Date();

    if (diff <= 0) {
      const hours = Math.floor(Math.abs(diff) / MS_PER_HOUR);
      if (hours > HOURS_PER_DAY) return `${Math.floor(hours / HOURS_PER_DAY)}d overdue`;
      return `${hours}h overdue`;
    }

    const hours = Math.floor(diff / MS_PER_HOUR);
    if (hours > LONG_DURATION_HOURS) return `${Math.floor(hours / HOURS_PER_DAY)}d`;
    return `${hours}h`;
  };

  render() {
    const { deadline } = this.props;
    if (!deadline) return null;

    const urgency = getUrgencyLevel(deadline);
    const config = URGENCY_CONFIG[urgency];
    const Icon = config.icon;

    return (
      <div
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.color}`}
      >
        <Icon className="w-3 h-3" />
        <span>{this.getTimeRemaining(deadline)}</span>
      </div>
    );
  }
}

export default DeadlinePicker;
