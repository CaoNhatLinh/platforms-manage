import React, { Component } from "react";

import { HiCalendar, HiChevronDown, HiXMark } from "react-icons/hi2";

import { Button, Stack } from "./";
import { formatDateRange } from "../../../utils/dateUtils";
import { MS_PER_DAY } from "../../../constants/time";
import { cn } from "../../../utils/uiUtils";

import Calendar from "./Calendar";

const PRESETS = [
  { id: "all_time", label: "All Time", days: null },
  { id: "last_7_days", label: "Last 7 days", days: 7 },
  { id: "last_14_days", label: "Last 14 days", days: 14 },
  { id: "last_30_days", label: "Last 30 days", days: 30 },
  { id: "last_90_days", label: "Last 90 days", days: 90 },
];

const PRESET_DAY_MAP = {
  7: "last_7_days",
  14: "last_14_days",
  30: "last_30_days",
  90: "last_90_days",
};

class DateRangePicker extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isOpen: false,
      showCalendar: false,
      tempStart: props.startDate,
      tempEnd: props.endDate,
      activePreset: this.determinePreset(props.startDate, props.endDate),
    };
    this.containerRef = React.createRef();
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
        activePreset: this.determinePreset(
          this.props.startDate,
          this.props.endDate,
        ),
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
      this.setState({ isOpen: false });
    }
  };

  determinePreset = (start, end) => {
    if (!start || !end) return "all_time";

    const diffDays = Math.ceil(Math.abs(end - start) / MS_PER_DAY);
    return PRESET_DAY_MAP[diffDays] || "custom";
  };

  handlePresetChange = (presetId) => {
    if (presetId === "custom") {
      this.setState({
        activePreset: "custom",
        showCalendar: true,
        tempStart: this.props.startDate || new Date(),
        tempEnd: this.props.endDate || new Date(),
      });
      return;
    }

    const preset = PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    if (preset.id === "all_time") {
      this.props.onChange({ startDate: null, endDate: null });
      this.setState({
        isOpen: false,
        showCalendar: false,
        activePreset: "all_time",
      });
      return;
    }

    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - preset.days);

    this.props.onChange({ startDate: start, endDate: end });
    this.setState({
      isOpen: false,
      showCalendar: false,
      activePreset: presetId,
    });
  };

  handleCalendarChange = (start, end) => {
    this.setState({ tempStart: start, tempEnd: end });
  };

  handleApplyCustomRange = () => {
    const { tempStart, tempEnd } = this.state;
    if (!tempStart || !tempEnd) return;

    this.props.onChange({ startDate: tempStart, endDate: tempEnd });
    this.setState({ isOpen: false });
  };

  handleCancelCustomRange = () => {
    this.setState({ isOpen: false });
  };

  handleClear = (e) => {
    e.stopPropagation();
    this.props.onChange({ startDate: null, endDate: null });
    this.setState({ activePreset: "all_time" });
  };

  toggleOpen = () => {
    this.setState((prev) => ({ isOpen: !prev.isOpen }));
  };

  handlePresetChangeFromData = (e) => {
    const presetId = e.currentTarget.dataset.presetId;
    if (presetId) this.handlePresetChange(presetId);
  };

  handleCustomPresetChange = () => {
    this.handlePresetChange("custom");
  };

  render() {
    const { startDate, endDate, minDate, maxDate, className } = this.props;
    const { isOpen, showCalendar, tempStart, tempEnd, activePreset } =
      this.state;

    return (
      <div
        ref={this.containerRef}
        className={cn("relative inline-block", className)}
      >
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={this.toggleOpen}
            className="min-w-[140px] justify-between bg-surface border-border hover:bg-background"
          >
            <div className="flex items-center gap-2 overflow-hidden">
              <HiCalendar className="w-4 h-4 text-text-muted flex-shrink-0" />
              <span className="text-text-main font-medium truncate">
                {startDate && endDate
                  ? formatDateRange(startDate, endDate)
                  : "All Time"}
              </span>
            </div>
            <HiChevronDown
              className={cn(
                "w-4 h-4 transition-transform text-text-muted flex-shrink-0 ml-2",
                isOpen && "rotate-180",
              )}
            />
          </Button>

          {activePreset !== "all_time" && (
            <Button
              variant="ghost"
              size="sm"
              onClick={this.handleClear}
              className="px-2 text-text-muted hover:text-text-main"
              title="Clear date filter"
            >
              <HiXMark className="w-4 h-4" />
            </Button>
          )}
        </div>

        {isOpen && (
          <div
            className={cn(
              "absolute top-full right-0 mt-2 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-lg)] shadow-md overflow-hidden z-50 flex flex-col sm:flex-row",
              showCalendar ? "min-w-[320px] sm:min-w-[600px]" : "w-auto",
            )}
          >
            <div
              className={cn(
                "bg-[var(--color-background)] p-2 border-[var(--color-border-subtle)]",
                showCalendar
                  ? "w-full sm:w-48 border-b sm:border-b-0 sm:border-r"
                  : "w-48",
              )}
            >
              <Stack gap={1}>
                {PRESETS.map((preset) => (
                  <Button
                    key={preset.id}
                    variant={
                      activePreset === preset.id && !showCalendar
                        ? "primary"
                        : "ghost"
                    }
                    size="sm"
                    data-preset-id={preset.id}
                    onClick={this.handlePresetChangeFromData}
                    className={cn(
                      "justify-start w-full font-medium transition-all rounded-[var(--radius-md)]",
                      activePreset === preset.id && !showCalendar
                        ? "shadow-sm"
                        : "hover:bg-[var(--color-surface)]",
                    )}
                  >
                    {preset.label}
                  </Button>
                ))}
                <Button
                  variant={showCalendar ? "primary" : "ghost"}
                  size="sm"
                  onClick={this.handleCustomPresetChange}
                  className={cn(
                    "justify-start w-full font-medium transition-all rounded-[var(--radius-md)]",
                    showCalendar && "shadow-sm",
                  )}
                >
                  Custom Range
                </Button>
              </Stack>
            </div>

            {showCalendar && (
              <div className="p-4 flex-1 bg-[var(--color-surface)] flex flex-col">
                <Calendar
                  startDate={tempStart}
                  endDate={tempEnd}
                  onRangeChange={this.handleCalendarChange}
                  minDate={minDate}
                  maxDate={maxDate}
                />
                <div className="border-t border-[var(--color-border)] pt-4 mt-4">
                  <Stack gap={4}>
                    <div className="flex gap-4">
                      <div className="flex-1">
                        <label className="text-xs font-semibold text-[var(--color-text-muted)] mb-1.5 block">
                          Start Date
                        </label>
                        <div className="px-3 py-2 border border-[var(--color-border)] rounded-[var(--radius-md)] text-sm bg-[var(--color-background)] text-[var(--color-text-main)] font-medium">
                          {tempStart?.toLocaleDateString() || "-"}
                        </div>
                      </div>
                      <div className="flex-1">
                        <label className="text-xs font-semibold text-[var(--color-text-muted)] mb-1.5 block">
                          End Date
                        </label>
                        <div className="px-3 py-2 border border-[var(--color-border)] rounded-[var(--radius-md)] text-sm bg-[var(--color-background)] text-[var(--color-text-main)] font-medium">
                          {tempEnd?.toLocaleDateString() || "-"}
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={this.handleCancelCustomRange}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={this.handleApplyCustomRange}
                      >
                        Apply
                      </Button>
                    </div>
                  </Stack>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }
}

export default DateRangePicker;
