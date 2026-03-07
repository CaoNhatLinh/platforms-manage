import { Component } from "react";

import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isBefore,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { DATE_FORMATS } from '../../../../../constants/dateFormats';
import { toast } from "react-hot-toast";
import {
  HiArrowPath,
  HiChevronLeft,
  HiChevronRight,
  HiExclamationTriangle,
  HiXMark,
} from "react-icons/hi2";

import { scheduleGroupsService } from "../../../../../services/scheduleGroupsService";
import { cn } from "../../../../../utils/uiUtils";
import { logError } from "../../../../../utils/logger";

class GroupQuickScheduleModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      loading: true,
      saving: false,
      currentMonth: new Date(),
      group: null,
      posts: [],
      scheduleTimes: [],
      postsMap: {},
      defaultTime: "09:00",
      customPostDates: new Set(),
      noGroupMessage: null,
    };
  }

  componentDidMount() {
    if (this.props.isOpen) {
      this.fetchGroupData();
    }
  }

  componentDidUpdate(prevProps) {
    if (!prevProps.isOpen && this.props.isOpen) {
      this.fetchGroupData();
    }
    if (this.props.isOpen && prevProps.groupId !== this.props.groupId) {
      this.fetchGroupData();
    }
  }

  fetchGroupData = async () => {
    const { groupId } = this.props;

    if (!groupId) {
      this.setState({
        loading: false,
        group: null,
        noGroupMessage:
          'This post is not part of a schedule group yet. Use "Duplicate" to create copies for different times.',
      });
      return;
    }

    try {
      this.setState({ loading: true });

      const groupData = await scheduleGroupsService.getGroup(groupId);
      const group = groupData.group;
      const posts = groupData.posts || [];

      const scheduleTimesSet = new Set();
      const postsMap = {};
      const customPostDates = new Set();
      const timeCounts = {};
      let mostFrequentTime = "09:00";

      posts.forEach((post) => {
        if (!post.scheduledTime) return;

        const date = new Date(post.scheduledTime);
        const dateKey = format(date, DATE_FORMATS.ISO_DATE);
        const timeStr = format(date, DATE_FORMATS.TIME_24H);

        scheduleTimesSet.add(post.scheduledTime);
        timeCounts[timeStr] = (timeCounts[timeStr] || 0) + 1;

        if (
          post.isDetachedSchedule === true ||
          post.contentSource === "CUSTOM"
        ) {
          customPostDates.add(dateKey);
        }

        if (!postsMap[dateKey]) {
          postsMap[dateKey] = [];
        }
        postsMap[dateKey].push(post);
      });

      let maxCount = 0;
      Object.entries(timeCounts).forEach(([time, count]) => {
        if (count > maxCount) {
          maxCount = count;
          mostFrequentTime = time;
        }
      });

      this.setState({
        group,
        posts, // Keep raw posts
        scheduleTimes: Array.from(scheduleTimesSet), // Use derived times
        postsMap,
        customPostDates,
        defaultTime: mostFrequentTime,
        loading: false,
        noGroupMessage: null,
      });
    } catch (error) {
      logError("[QuickSchedule] Failed to fetch data", error);
      toast.error("Failed to load group schedule");
      this.props.onClose();
    }
  };

  handlePrevMonth = () => {
    this.setState((prev) => ({
      currentMonth: subMonths(prev.currentMonth, 1),
    }));
  };

  handleNextMonth = () => {
    this.setState((prev) => ({
      currentMonth: addMonths(prev.currentMonth, 1),
    }));
  };

  handleDateClick = (day) => {
    const dateKey = format(day, DATE_FORMATS.ISO_DATE);
    const { scheduleTimes, defaultTime, customPostDates } = this.state;

    if (customPostDates.has(dateKey)) {
      toast("This date has a custom post. Edit it individually.", {
        icon: <HiExclamationTriangle className="text-amber-500" />,
      });
      return;
    }

    const existingIndex = scheduleTimes.findIndex((t) =>
      isSameDay(new Date(t), day),
    );

    const newScheduleTimes = [...scheduleTimes];

    if (existingIndex >= 0) {
      newScheduleTimes.splice(existingIndex, 1);
    } else {
      const [hours, mins] = defaultTime.split(":").map(Number);
      const newDate = new Date(day);
      newDate.setHours(hours, mins, 0, 0);
      newScheduleTimes.push(newDate.toISOString());
    }

    this.setState({ scheduleTimes: newScheduleTimes });
  };

  handleSave = async () => {
    const { group, scheduleTimes, saving } = this.state;
    if (saving) return;

    this.setState({ saving: true });
    try {
      const payload = {
        content: group.content,
        mediaUrls: group.mediaUrls,
        scheduleTimes: scheduleTimes,
        updateAllPosts: false,
        expectedVersion: group.version,
      };

      await scheduleGroupsService.updateGroup(group.id, payload);
      toast.success("Schedule updated");
      this.props.onSuccess && this.props.onSuccess();
      this.props.onClose();
    } catch (error) {
      logError("Failed to save schedule", error);
      toast.error(error.message || "Failed to update schedule");
      this.setState({ saving: false });
    }
  };

  handleStopPropagation = (e) => {
    e.stopPropagation();
  };

  handleCalendarDayClick = (e) => {
    const dateStr = e.currentTarget.dataset.date;
    if (!dateStr) return;
    const day = new Date(dateStr);

    const { scheduleTimes, customPostDates } = this.state;
    const isPast = isBefore(day, startOfDay(new Date()));
    const isScheduled = scheduleTimes.some((t) => isSameDay(new Date(t), day));
    const isCustom = customPostDates.has(format(day, DATE_FORMATS.ISO_DATE));

    if (!isPast || isScheduled || isCustom) {
      this.handleDateClick(day);
    }
  };

  render() {
    const { isOpen, onClose } = this.props;
    const {
      currentMonth,
      loading,
      scheduleTimes,
      customPostDates,
      saving,
      defaultTime,
      noGroupMessage,
    } = this.state;

    if (!isOpen) return null;

    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });
    const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    return (
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      >
        <div
          className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200"
          onClick={this.handleStopPropagation}
        >
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-lg text-slate-800">
              Quick Group Schedule
            </h3>
            <button
              onClick={onClose}
              className="p-1 rounded-full hover:bg-slate-100 text-slate-500"
            >
              <HiXMark size={20} />
            </button>
          </div>

          {loading ? (
            <div className="h-80 flex items-center justify-center">
              <HiArrowPath className="w-8 h-8 text-blue-500 animate-spin" />
            </div>
          ) : noGroupMessage ? (
            <div className="p-8 text-center">
              <HiExclamationTriangle className="w-12 h-12 mx-auto text-amber-400 mb-4" />
              <h4 className="font-semibold text-slate-800 mb-2">
                No Schedule Group
              </h4>
              <p className="text-sm text-slate-500 max-w-xs mx-auto">
                {noGroupMessage}
              </p>
              <button
                onClick={onClose}
                className="mt-6 px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-sm font-medium transition-colors"
              >
                Got it
              </button>
            </div>
          ) : (
            <div className="p-5">
              <div className="flex items-center justify-between mb-6 px-1">
                <button
                  onClick={this.handlePrevMonth}
                  className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
                >
                  <HiChevronLeft size={20} />
                </button>
                <span className="font-bold text-slate-800 text-base">
                  {format(currentMonth, DATE_FORMATS.MONTH_YEAR)}
                </span>
                <button
                  onClick={this.handleNextMonth}
                  className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
                >
                  <HiChevronRight size={20} />
                </button>
              </div>

              <div>
                <div className="grid grid-cols-7 mb-2">
                  {weekDays.map((d) => (
                    <div
                      key={d}
                      className="text-center text-[11px] font-bold text-slate-400 uppercase tracking-wide"
                    >
                      {d}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-y-1 gap-x-1">
                  {calendarDays.map((day) => {
                    const dateKey = format(day, DATE_FORMATS.ISO_DATE);
                    const isCurrentMonth = isSameMonth(day, currentMonth);
                    const isScheduled = scheduleTimes.some((t) =>
                      isSameDay(new Date(t), day),
                    );
                    const isCustom = customPostDates.has(dateKey);
                    const isPast = isBefore(day, startOfDay(new Date()));

                    return (
                      <div
                        key={day.toISOString()}
                        className={cn(
                          "aspect-square rounded-full flex items-center justify-center relative cursor-pointer transition-all text-sm font-medium select-none mx-auto w-10 h-10",
                          !isCurrentMonth && "opacity-0 pointer-events-none",
                          !isCurrentMonth && "hidden",

                          isCustom
                            ? "bg-amber-100 text-amber-700 ring-1 ring-inset ring-amber-300 cursor-not-allowed"
                            : isScheduled
                              ? "bg-indigo-600 text-white shadow-sm hover:bg-indigo-700"
                              : "text-slate-700 hover:bg-slate-100",

                          isPast &&
                            !isScheduled &&
                            !isCustom &&
                            "opacity-30 cursor-not-allowed hover:bg-transparent text-slate-400",
                        )}
                        data-date={day.toISOString()}
                        onClick={this.handleCalendarDayClick}
                      >
                        {format(day, DATE_FORMATS.DAY_OF_MONTH)}
                        {isCustom && (
                          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2">
                            <div className="w-1 h-1 rounded-full bg-amber-500"></div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-indigo-600"></div>
                    <span>Scheduled</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-100 ring-1 ring-inset ring-amber-300"></div>
                    <span>Custom</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-slate-500">
                    Time:
                  </label>
                  <div className="relative">
                    <input
                      type="time"
                      value={defaultTime}
                      onChange={(e) =>
                        this.setState({ defaultTime: e.target.value })
                      }
                      className="bg-slate-50 border border-slate-200 rounded-md px-2 py-1 text-sm text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all cursor-pointer hover:bg-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="bg-slate-50 px-5 py-4 flex justify-between items-center border-t border-slate-100">
            <span className="text-xs text-slate-500">
              {scheduleTimes.length} items selected
            </span>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={this.handleSave}
                disabled={loading || saving}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-md shadow-sm disabled:opacity-50 flex items-center gap-2 transition-colors"
              >
                {saving && <HiArrowPath className="w-4 h-4 animate-spin" />}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default GroupQuickScheduleModal;
