/**
 * ComposerFooter Component
 *
 * Footer c?a Composer v?i schedule button v� post actions
 */
import React, { Component } from "react";
import {
  HiCalendar,
  HiArrowPath,
  HiPaperAirplane,
  HiChevronUp,
  HiBookmark,
  HiShieldCheck,
} from "react-icons/hi2";
import { toast } from "react-hot-toast";
import { format, isValid } from "date-fns";
import { cn } from "@/shared/utils/uiUtils";
import { aiService } from "@/shared/services/aiService";
import { SchedulePopover } from "../scheduling";
import { formatForDatetimeInput } from "@/shared/utils/dateUtils";
import { logError, logInfo } from "@/shared/utils/logger";

class ComposerFooter extends Component {
  constructor(props) {
    super(props);
    this.state = {
      showSchedulePopover: false,
      aiRecommendations: [],
      // Multi-schedule state (SocialPilot style)
      schedules: [{ id: "schedule_init", date: "", time: "" }],
      aiSuggestions: [],
      daysRange: 1, // Default to 1 day
      spreadTimings: false,
      selectedScheduleCount: 0, // Number of selected schedules for preview
    };
  }

  componentDidMount() {
    // If initialScheduleDate provided (from calendar click), auto-fill the first schedule entry
    const { initialScheduleDate } = this.props;
    if (initialScheduleDate) {
      const initDate = new Date(initialScheduleDate);
      const dateStr = initDate.toISOString().split("T")[0]; // yyyy-MM-dd
      const hours = String(initDate.getHours()).padStart(2, "0");
      const mins = String(initDate.getMinutes()).padStart(2, "0");
      const timeStr = `${hours}:${mins}`;

      this.setState({
        schedules: [{ id: "schedule_init", date: dateStr, time: timeStr }],
        aiSuggestions: this.generateAiSuggestions(
          this.state.daysRange,
          initialScheduleDate,
        ).map((s) => ({ ...s, selected: false })),
      });
    }
  }

  componentDidUpdate(prevProps) {
    // If platform changes while popover is open, refetch
    if (
      this.state.showSchedulePopover &&
      prevProps.activeTab !== this.props.activeTab
    ) {
      this.fetchAISuggestions(this.state.daysRange);
    }
  }

  // Generate AI suggestions based on daysRange and optional baseDate
  generateAiSuggestions = (daysRange, baseDate = null) => {
    const suggestions = [];
    // If baseDate provided (from calendar click), use it; otherwise use current time
    const startDate = baseDate ? new Date(baseDate) : new Date();
    const peakHours = [7, 9, 13, 15, 19, 21]; // Common engagement hours

    for (let day = 0; day < daysRange; day++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + day);

      // Pick 2 random peak hours per day
      const todayHours = [...peakHours]
        .sort(() => Math.random() - 0.5)
        .slice(0, 2);
      todayHours.forEach((hour) => {
        const dt = new Date(date);
        dt.setHours(hour, 0, 0, 0);
        if (dt > new Date()) {
          // Only future times
          suggestions.push({ datetime: dt.toISOString(), selected: false });
        }
      });
    }
    return suggestions.slice(0, 6); // Max 6 suggestions
  };

  toggleSchedulePopover = () => {
    const willOpen = !this.state.showSchedulePopover;
    this.setState({ showSchedulePopover: willOpen });

    // Fetch AI suggestions when popover opens
    // Use initialScheduleDate if provided (from calendar click)
    const baseDate = this.props.initialScheduleDate;
    if (willOpen && this.state.aiSuggestions.length === 0) {
      // 1. Set stable fallback immediately to prevent render-randomization
      const initialFallback = this.generateAiSuggestions(
        this.state.daysRange,
        baseDate,
      );
      this.setState({
        aiSuggestions: initialFallback.map((s) => ({ ...s, selected: false })),
      });

      // 2. Fetch real data (will overwrite fallback)
      this.fetchAISuggestions(this.state.daysRange);
    }
  };

  handlePostClick = () => {
    const { hasContent, onPost } = this.props;
    if (!hasContent) return;
    onPost();
  };

  handleClearSchedule = () => {
    const { onScheduleDateChange } = this.props;
    onScheduleDateChange("");
    this.setState({
      showSchedulePopover: false,
      schedules: [{ id: "schedule_init", date: "", time: "" }],
      aiSuggestions: this.generateAiSuggestions(this.state.daysRange).map(
        (s) => ({ ...s, selected: false }),
      ),
    });
  };

  handleConfirm = () => {
    const { schedules, aiSuggestions } = this.state;
    const { onScheduleTimesChange, onScheduleDateChange } = this.props;

    // Import dynamically to avoid circular deps
    import("../../utils/scheduleUtils").then(({ combineScheduleSources }) => {
      const scheduleTimes = combineScheduleSources({
        aiSuggestions,
        manualSchedules: schedules,
      });

      if (scheduleTimes.length > 0) {
        // Sort by datetime first
        scheduleTimes.sort((a, b) => a.getTime() - b.getTime());

        // Always update single scheduleDate for preview display (first time)
        // Use formatForDatetimeInput to ensure correct local timezone format
        if (onScheduleDateChange) {
          onScheduleDateChange(formatForDatetimeInput(scheduleTimes[0]));
        }

        // Pass all scheduleTimes to parent for multi-schedule
        if (onScheduleTimesChange) {
          onScheduleTimesChange(scheduleTimes);
        }

        // Store total count for preview UI
        this.setState({
          showSchedulePopover: false,
          selectedScheduleCount: scheduleTimes.length,
        });
      } else {
        this.setState({ showSchedulePopover: false });
      }
    });
  };

  handleBulkScheduleConfirm = () => {
    const { schedules, aiSuggestions } = this.state;
    const { selectedMediaInfo, onBulkScheduleApply } = this.props;

    // Import dynamically to avoid circular deps
    import("../../utils/scheduleUtils").then(({ combineScheduleSources }) => {
      const scheduleTimes = combineScheduleSources({
        aiSuggestions,
        manualSchedules: schedules,
      });

      if (
        scheduleTimes.length > 0 &&
        selectedMediaInfo &&
        selectedMediaInfo.selectedIds &&
        selectedMediaInfo.selectedIds.length > 0
      ) {
        // Apply schedule times to selected media
        if (onBulkScheduleApply) {
          onBulkScheduleApply({
            mediaType: selectedMediaInfo.type,
            selectedIds: selectedMediaInfo.selectedIds,
            scheduleTimes: scheduleTimes,
          });
        }

        this.setState({
          showSchedulePopover: false,
          selectedScheduleCount: scheduleTimes.length,
        });

        toast.success(
          `Applied ${scheduleTimes.length} schedule times to ${selectedMediaInfo.selectedIds.length} selected ${selectedMediaInfo.type}(s)`,
        );
      } else {
        this.setState({ showSchedulePopover: false });
      }
    });
  };

  // Fetch AI suggested times from API
  fetchAISuggestions = async (daysRange) => {
    try {
      const { activeTab } = this.props;
      const platform = activeTab || "facebook";
      const result = await aiService.getRecommendedTimes(platform, daysRange);

      if (
        result.success &&
        result.data &&
        result.data.suggestions &&
        result.data.suggestions.length > 0
      ) {
        // Standard API response structure
        const formatted = result.data.suggestions.map((s) => ({
          datetime: s.datetime,
          label: s.label,
          selected: false,
        }));
        this.setState({
          aiSuggestions: formatted,
          aiRecommendations: result.data.recommendations || [],
        });
      } else if (result.suggestions && result.suggestions.length > 0) {
        // Fallback for direct suggestions structure
        const formatted = result.suggestions.map((s) => ({
          datetime: s.datetime,
          label: s.label,
          selected: false,
        }));
        this.setState({
          aiSuggestions: formatted,
          aiRecommendations: result.recommendations || [],
        });
      } else {
        // API returned success but no suggestions or unexpected structure - Use local fallback
        logInfo("AI API returned empty or invalid data, using local fallback");
        const fallback = this.generateAiSuggestions(daysRange);
        this.setState({
          aiSuggestions: fallback.map((s) => ({ ...s, selected: false })),
        });
      }
    } catch (error) {
      logError("Failed to fetch AI suggestions", error);
      // On error, use local fallback
      const fallback = this.generateAiSuggestions(daysRange);
      this.setState({
        aiSuggestions: fallback.map((s) => ({ ...s, selected: false })),
      });
    }
  };

  handleApplyRecommendation = (datetime) => {
    const time = new Date(datetime);
    // Use formatForDatetimeInput for correct local timezone
    const formattedTime = formatForDatetimeInput(time);
    this.props.onScheduleDateChange(formattedTime);
    this.setState({ showSchedulePopover: false });
    toast.success(`Scheduled for ${format(time, "MMM d, h:mm a")} via AI`);
  };

  getButtonText = () => {
    const { isSubmitting, isEditMode, scheduleDate, isGroupEdit } = this.props;
    if (isSubmitting) return "Processing...";
    if (isGroupEdit) return "Update Group";
    if (isEditMode) return scheduleDate ? "Update Schedule" : "Update Post";
    return scheduleDate ? "Schedule Post" : "Post Now";
  };

  render() {
    const {
      onSaveDraft,
      isSubmitting,
      scheduleDate,
      onScheduleDateChange,
      isReel = false,
      isStory = false,
      hasContent = false,
      canSaveDraft = false,
      selectedMediaInfo = null,
      // onBulkScheduleApply = null,
    } = this.props;
    const { showSchedulePopover } = this.state;

    return (
      <div className="bg-white border-t border-slate-200 px-6 py-3 flex items-center justify-between shrink-0 z-50 relative shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.02)] min-h-[72px] transition-all">
        {/* Schedule Button - Hide for Reel and Story */}
        <div className="flex-1 flex justify-start">
          {!isReel && !isStory && (
            <div className="relative">
              <button
                onClick={this.toggleSchedulePopover}
                className={cn(
                  "group flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all border",
                  scheduleDate
                    ? "bg-slate-100 text-slate-900 border-slate-300 shadow-sm"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900",
                )}
              >
                <HiCalendar
                  size={18}
                  className={
                    scheduleDate
                      ? "text-slate-900"
                      : "text-slate-400 group-hover:text-slate-600"
                  }
                />
                <div className="flex flex-col items-start leading-none gap-0.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider group-hover:text-slate-500 transition-colors">
                    {scheduleDate ? "Scheduled for" : "Publishing"}
                  </span>
                  <span className="text-xs font-bold flex items-center gap-1">
                    {scheduleDate && isValid(new Date(scheduleDate))
                      ? format(new Date(scheduleDate), "MMM d, h:mm a")
                      : "Post Immediately"}
                    {this.state.selectedScheduleCount > 1 && (
                      <span className="px-1.5 py-0.5 bg-slate-900 text-white text-[10px] font-bold rounded">
                        +{this.state.selectedScheduleCount - 1}
                      </span>
                    )}
                  </span>
                </div>
                <HiChevronUp
                  size={14}
                  className={cn(
                    "ml-1 text-slate-400 transition-transform group-hover:text-slate-600",
                    showSchedulePopover && "rotate-180",
                  )}
                />
              </button>

              {/* Schedule Popover Component */}
              {showSchedulePopover && (
                <SchedulePopover
                  // Multi-schedule props (SocialPilot style)
                  schedules={this.state.schedules}
                  onSchedulesChange={(schedules) =>
                    this.setState({ schedules })
                  }
                  aiSuggestions={this.state.aiSuggestions}
                  onToggleAiSuggestion={(idx) => {
                    const updated = [...this.state.aiSuggestions];
                    if (updated.length === 0) {
                      const generated = this.generateAiSuggestions(
                        this.state.daysRange,
                      );
                      generated[idx].selected = true;
                      this.setState({ aiSuggestions: generated });
                    } else {
                      updated[idx].selected = !updated[idx].selected;
                      this.setState({ aiSuggestions: updated });
                    }
                  }}
                  daysRange={this.state.daysRange}
                  onDaysRangeChange={(days) => {
                    this.setState({ daysRange: days });
                    // Refetch from API when daysRange changes
                    this.fetchAISuggestions(days);
                  }}
                  spreadTimings={this.state.spreadTimings}
                  onSpreadTimingsChange={(val) =>
                    this.setState({ spreadTimings: val })
                  }
                  // Legacy single schedule (fallback)
                  scheduleDate={scheduleDate}
                  onScheduleDateChange={onScheduleDateChange}
                  // Actions
                  onClose={() => this.setState({ showSchedulePopover: false })}
                  onSchedule={this.handleConfirm}
                />
              )}
            </div>
          )}

          {/* Scheduled Times Button for Selected Media */}
          {selectedMediaInfo &&
            selectedMediaInfo.selectedIds &&
            selectedMediaInfo.selectedIds.length > 0 && (
              <div className="relative ml-3">
                <button
                  onClick={this.toggleSchedulePopover}
                  className="group flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all border bg-slate-50 text-slate-900 border-slate-200 hover:border-slate-300 hover:bg-slate-100"
                >
                  <HiCalendar size={18} className="text-slate-700" />
                  <div className="flex flex-col items-start leading-none gap-0.5">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Scheduled Times
                    </span>
                    <span className="text-xs font-bold">
                      {selectedMediaInfo.selectedIds.length} selected
                    </span>
                  </div>
                  <HiChevronUp
                    size={14}
                    className={cn(
                      "ml-1 text-slate-400 transition-transform",
                      showSchedulePopover && "rotate-180",
                    )}
                  />
                </button>

                {/* Schedule Popover for Selected Media */}
                {showSchedulePopover && (
                  <SchedulePopover
                    // Multi-schedule props (SocialPilot style)
                    schedules={this.state.schedules}
                    onSchedulesChange={(schedules) =>
                      this.setState({ schedules })
                    }
                    aiSuggestions={this.state.aiSuggestions}
                    onToggleAiSuggestion={(idx) => {
                      const updated = [...this.state.aiSuggestions];
                      if (updated.length === 0) {
                        const generated = this.generateAiSuggestions(
                          this.state.daysRange,
                        );
                        generated[idx].selected = true;
                        this.setState({ aiSuggestions: generated });
                      } else {
                        updated[idx].selected = !updated[idx].selected;
                        this.setState({ aiSuggestions: updated });
                      }
                    }}
                    daysRange={this.state.daysRange}
                    onDaysRangeChange={(days) => {
                      this.setState({ daysRange: days });
                      // Refetch from API when daysRange changes
                      this.fetchAISuggestions(days);
                    }}
                    spreadTimings={this.state.spreadTimings}
                    onSpreadTimingsChange={(val) =>
                      this.setState({ spreadTimings: val })
                    }
                    // Legacy single schedule (fallback)
                    scheduleDate={scheduleDate}
                    onScheduleDateChange={onScheduleDateChange}
                    // Actions - Modified for bulk scheduling
                    onClose={() =>
                      this.setState({ showSchedulePopover: false })
                    }
                    onSchedule={() => this.handleBulkScheduleConfirm()}
                  />
                )}
              </div>
            )}
        </div>

        {/* Action Buttons */}
        <div className="flex-1 flex justify-end gap-3">
          {onSaveDraft && !isReel && (
            <button
              onClick={onSaveDraft}
              disabled={isSubmitting || !canSaveDraft}
              title="Save to Firebase for later"
              className="hidden sm:flex items-center gap-2 px-4 py-2.5 text-slate-500 font-semibold hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed group"
            >
              <HiBookmark
                size={18}
                className="group-hover:scale-110 transition-transform"
              />
              <span className="text-xs font-bold">Save Draft</span>
            </button>
          )}
          {this.props.onSubmitForApproval && !isReel && !isStory && (
            <button
              onClick={this.props.onSubmitForApproval}
              disabled={isSubmitting || !hasContent}
              title="Submit this post for moderator approval"
              className="hidden sm:flex items-center gap-2 px-4 py-2.5 text-amber-600 font-semibold hover:text-amber-800 hover:bg-amber-50 rounded-lg transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed group border border-amber-200"
            >
              <HiShieldCheck
                size={18}
                className="group-hover:scale-110 transition-transform"
              />
              <span className="text-xs font-bold">Submit for Approval</span>
            </button>
          )}
          <button
            onClick={this.handlePostClick}
            disabled={isSubmitting || !hasContent}
            className={cn(
              "px-6 py-2.5 rounded-lg font-bold text-sm text-white shadow-lg transition-all duration-200 flex items-center gap-2.5",
              isSubmitting || !hasContent
                ? "bg-slate-100 text-slate-400 shadow-none cursor-not-allowed border border-slate-200"
                : "bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm hover:shadow active:scale-95",
            )}
          >
            {isSubmitting ? (
              <>
                <HiArrowPath size={18} className="animate-spin" />
                <span className="whitespace-nowrap">Processing...</span>
              </>
            ) : (
              <>
                <span className="whitespace-nowrap">
                  {this.getButtonText()}
                </span>
                <HiPaperAirplane
                  size={16}
                  className={scheduleDate ? "" : "-rotate-45 mb-1"}
                />
              </>
            )}
          </button>
        </div>
      </div>
    );
  }
}

export default ComposerFooter;
