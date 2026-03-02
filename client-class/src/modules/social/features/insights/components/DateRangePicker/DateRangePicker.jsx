import React, { Component, createRef } from "react";
import { HiCalendar as CalendarIcon, HiChevronDown } from "react-icons/hi2";
import Calendar from "./Calendar";
import PresetList from "./PresetList";
import { formatDateRange } from "@/shared/utils/dateUtils";
import { PLATFORM_CONFIG } from "../../utils/platformConfig";

/**
 * DateRangePicker - Complete date range picker v?i presets v� calendar
 * Gi?ng Meta Business Suite
 * Class Component
 */
class DateRangePicker extends Component {
  static defaultProps = {
    platform: "facebook",
    startDate: null,
    endDate: null,
    activePreset: "last_7_days",
    onPresetChange: null,
    onCustomRangeChange: null,
    className: "",
  };

  constructor(props) {
    super(props);
    this.state = {
      isOpen: false,
      showCalendar: false,
      tempStart: props.startDate,
      tempEnd: props.endDate,
    };
    this.containerRef = createRef();
  }

  componentDidMount() {
    document.addEventListener("mousedown", this.handleClickOutside);
  }

  componentWillUnmount() {
    document.removeEventListener("mousedown", this.handleClickOutside);
  }

  componentDidUpdate(prevProps) {
    if (
      prevProps.startDate !== this.props.startDate ||
      prevProps.endDate !== this.props.endDate
    ) {
      this.setState({
        tempStart: this.props.startDate,
        tempEnd: this.props.endDate,
      });
    }
  }

  handleClickOutside = (event) => {
    if (
      this.containerRef.current &&
      !this.containerRef.current.contains(event.target)
    ) {
      this.setState({ isOpen: false, showCalendar: false });
    }
  };

  handlePresetSelect = (presetKey) => {
    const { startDate, endDate, onPresetChange } = this.props;

    if (presetKey === "custom") {
      this.setState({
        showCalendar: true,
        tempStart: startDate,
        tempEnd: endDate,
      });
    } else {
      onPresetChange?.(presetKey);
      this.setState({ isOpen: false, showCalendar: false });
    }
  };

  handleCalendarChange = (start, end) => {
    this.setState({ tempStart: start, tempEnd: end });
  };

  handleApply = () => {
    const { onCustomRangeChange } = this.props;
    const { tempStart, tempEnd } = this.state;

    onCustomRangeChange?.(tempStart, tempEnd);
    this.setState({ isOpen: false, showCalendar: false });
  };

  handleCancel = () => {
    const { startDate, endDate } = this.props;
    this.setState({
      tempStart: startDate,
      tempEnd: endDate,
      showCalendar: false,
    });
  };

  getMaxDate = () => new Date();

  getMinDate = () => {
    const { platform } = this.props;
    const config = PLATFORM_CONFIG[platform] || PLATFORM_CONFIG.facebook;
    const date = new Date();
    date.setDate(date.getDate() - config.maxDateRange);
    return date;
  };

  render() {
    const { platform, startDate, endDate, activePreset, className } =
      this.props;
    const { isOpen, showCalendar, tempStart, tempEnd } = this.state;

    const config = PLATFORM_CONFIG[platform] || PLATFORM_CONFIG.facebook;

    return (
      <div ref={this.containerRef} className={`relative ${className}`}>
        <button
          type="button"
          onClick={() => this.setState((s) => ({ isOpen: !s.isOpen }))}
          className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-300 rounded-sm hover:border-slate-300 transition-colors"
        >
          <CalendarIcon className="w-4 h-4 text-slate-500" />
          <span className="text-sm font-medium text-slate-700">
            {formatDateRange(startDate, endDate)}
          </span>
          <HiChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        </button>
        {isOpen && (
          <div className="absolute top-full right-0 mt-2 bg-white border border-slate-300 rounded-sm shadow-xl z-50 overflow-hidden">
            <div className="flex">
              <div className="w-48 border-r border-slate-300 p-3 bg-slate-50">
                <PresetList
                  platform={platform}
                  activePreset={showCalendar ? "custom" : activePreset}
                  onSelect={this.handlePresetSelect}
                />
              </div>
              {showCalendar && (
                <div className="p-4">
                  <Calendar
                    startDate={tempStart}
                    endDate={tempEnd}
                    onRangeChange={this.handleCalendarChange}
                    minDate={this.getMinDate()}
                    maxDate={this.getMaxDate()}
                  />
                  <div className="border-t border-slate-300 pt-4 mt-4">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="flex-1">
                        <label className="block text-xs text-slate-500 mb-1">
                          Start date
                        </label>
                        <input
                          type="text"
                          readOnly
                          value={
                            tempStart?.toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            }) || ""
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-sm text-sm"
                        />
                      </div>
                      <span className="text-slate-400 mt-5">-</span>
                      <div className="flex-1">
                        <label className="block text-xs text-slate-500 mb-1">
                          End date
                        </label>
                        <input
                          type="text"
                          readOnly
                          value={
                            tempEnd?.toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            }) || ""
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-sm text-sm"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={this.handleCancel}
                        className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-sm transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={this.handleApply}
                        className="px-4 py-2 text-sm bg-blue-600 text-white rounded-sm hover:bg-blue-700 transition-colors"
                      >
                        Update
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-300 text-xs text-slate-500">
              Max {config.maxDateRange} days for {config.name}
            </div>
          </div>
        )}
      </div>
    );
  }
}

export default DateRangePicker;
