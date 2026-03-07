import { Component } from "react";

import { HiChevronLeft, HiChevronRight } from "react-icons/hi2";

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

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

  renderMonth({ month, year }) {
    const { startDate, endDate } = this.props;
    const daysInMonth = this.getDaysInMonth(month, year);
    const firstDay = this.getFirstDayOfWeek(month, year);
    const todayStr = new Date().toDateString();
    const startStr = startDate?.toDateString();
    const endStr = endDate?.toDateString();

    const days = [];

    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="w-9 h-9" />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dateStr = date.toDateString();

      const disabled = this.isDisabled(date);
      const isBound = dateStr === startStr || dateStr === endStr;
      const inRange =
        startDate && endDate && date >= startDate && date <= endDate;
      const today = dateStr === todayStr;

      let className =
        "w-9 h-9 flex items-center justify-center text-sm rounded-full transition-colors ";

      if (disabled) {
        className += "text-slate-300 cursor-not-allowed";
      } else if (isBound) {
        className += "bg-blue-600 text-white font-medium";
      } else if (inRange) {
        className += "bg-blue-100 text-blue-800";
      } else if (today) {
        className += "border border-blue-600 text-blue-600 hover:bg-blue-50";
      } else {
        className += "text-slate-700 hover:bg-slate-100";
      }

      days.push(
        <button
          key={day}
          type="button"
          disabled={disabled}
          data-date={date.toISOString()}
          onClick={this.handleDayButtonClick}
          className={className}
        >
          {day}
        </button>,
      );
    }

    return (
      <div className="w-64">
        <div className="text-center font-semibold text-slate-800 mb-4">
          {new Date(year, month).toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })}
        </div>

        <div className="grid grid-cols-7 gap-1 mb-2">
          {WEEKDAY_LABELS.map((d) => (
            <div
              key={d}
              className="w-9 h-6 flex items-center justify-center text-xs text-slate-500"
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
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={this.goToPrevMonth}
            className="p-1 rounded hover:bg-slate-100 text-slate-600"
          >
            <HiChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={this.goToNextMonth}
            className="p-1 rounded hover:bg-slate-100 text-slate-600"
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
