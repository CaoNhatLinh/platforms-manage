import React, { Component } from "react";

import { HiChevronLeft, HiChevronRight } from "react-icons/hi2";

import { cn } from "../../../utils/uiUtils";

class Calendar extends Component {
  static defaultProps = {
    startDate: null,
    endDate: null,
    onRangeChange: null,
    minDate: null,
    maxDate: null,
  };

  constructor(props) {
    super(props);
    const date = new Date(props.startDate || new Date());
    this.state = {
      leftMonth: { month: date.getMonth(), year: date.getFullYear() },
      selecting: null,
      hoverDate: null,
    };
  }

  getRightMonth() {
    const { leftMonth } = this.state;
    let month = leftMonth.month + 1;
    let year = leftMonth.year;
    if (month > 11) {
      month = 0;
      year += 1;
    }
    return { month, year };
  }

  goToPrevMonth = () => {
    this.setState(({ leftMonth }) => {
      let month = leftMonth.month - 1;
      let year = leftMonth.year;
      if (month < 0) {
        month = 11;
        year -= 1;
      }
      return { leftMonth: { month, year } };
    });
  };

  goToNextMonth = () => {
    this.setState(({ leftMonth }) => {
      let month = leftMonth.month + 1;
      let year = leftMonth.year;
      if (month > 11) {
        month = 0;
        year += 1;
      }
      return { leftMonth: { month, year } };
    });
  };

  getDaysInMonth(month, year) {
    return new Date(year, month + 1, 0).getDate();
  }

  getFirstDayOfWeek(month, year) {
    return new Date(year, month, 1).getDay();
  }

  isInRange(date) {
    const { startDate, endDate } = this.props;
    if (!startDate || !endDate) return false;
    return date >= startDate && date <= endDate;
  }

  isStartDate(date) {
    const { startDate } = this.props;
    if (!startDate) return false;
    return date.toDateString() === startDate.toDateString();
  }

  isEndDate(date) {
    const { endDate } = this.props;
    if (!endDate) return false;
    return date.toDateString() === endDate.toDateString();
  }

  isToday(date) {
    return date.toDateString() === new Date().toDateString();
  }

  isDisabled(date) {
    const { minDate, maxDate } = this.props;
    if (minDate && date < minDate) return true;
    if (maxDate && date > maxDate) return true;
    return false;
  }

  handleDayClick = (date) => {
    const { startDate, onRangeChange } = this.props;
    const { selecting } = this.state;

    if (this.isDisabled(date)) return;

    if (!selecting || selecting === "start") {
      onRangeChange?.(date, date);
      this.setState({ selecting: "end" });
    } else {
      if (date < startDate) {
        onRangeChange?.(date, startDate);
      } else {
        onRangeChange?.(startDate, date);
      }
      this.setState({ selecting: null });
    }
  };

  handleDayButtonClick = (e) => {
    const dateStr = e.currentTarget.dataset.date;
    this.handleDayClick(new Date(dateStr));
  };

  handleMouseEnterDay = (e) => {
    const dateStr = e.currentTarget.dataset.date;
    this.setState({ hoverDate: new Date(dateStr) });
  };

  renderMonth({ month, year }) {
    const daysInMonth = this.getDaysInMonth(month, year);
    const firstDay = this.getFirstDayOfWeek(month, year);
    const days = [];

    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="w-9 h-9" />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const disabled = this.isDisabled(date);
      const inRange = this.isInRange(date);
      const start = this.isStartDate(date);
      const end = this.isEndDate(date);
      const today = this.isToday(date);

      let className = cn(
        "w-9 h-9 flex items-center justify-center text-sm rounded-full transition-colors",
        disabled
          ? "text-text-muted/50 cursor-not-allowed"
          : start || end
            ? "bg-primary text-primary-foreground font-medium hover:bg-primary-hover"
            : inRange
              ? "bg-primary/10 text-primary"
              : today
                ? "border border-primary text-primary hover:bg-primary/5"
                : "text-text-main hover:bg-secondary/10",
      );

      days.push(
        <button
          key={day}
          type="button"
          disabled={disabled}
          data-date={date.toISOString()}
          onClick={this.handleDayButtonClick}
          onMouseEnter={this.handleMouseEnterDay}
          className={className}
        >
          {day}
        </button>,
      );
    }

    return (
      <div className="w-64">
        <div className="text-center font-semibold text-text-main mb-4">
          {new Date(year, month).toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })}
        </div>

        <div className="grid grid-cols-7 gap-1 mb-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div
              key={d}
              className="w-9 h-6 flex items-center justify-center text-xs text-text-muted"
            >
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">{days}</div>
      </div>
    );
  }

  render() {
    const { leftMonth } = this.state;
    const rightMonth = this.getRightMonth();

    return (
      <div className="p-4 bg-surface rounded-md">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={this.goToPrevMonth}
            className="p-1 rounded hover:bg-secondary/10 text-text-muted hover:text-text-main transition-colors"
          >
            <HiChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={this.goToNextMonth}
            className="p-1 rounded hover:bg-secondary/10 text-text-muted hover:text-text-main transition-colors"
          >
            <HiChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-8">
          {this.renderMonth(leftMonth)}
          {this.renderMonth(rightMonth)}
        </div>
      </div>
    );
  }
}

export default Calendar;
