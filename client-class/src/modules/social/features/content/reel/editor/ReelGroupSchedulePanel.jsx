import React from 'react';

var SCHEDULE_OPTIONS = [
  { value: 'draft', label: 'Save as draft' },
  { value: 'onePerDay', label: 'One post per day' },
  { value: 'twoPerDay', label: 'Two posts per day' },
  { value: 'onePerWeek', label: 'One post per week' },
];

/**
 * ReelGroupSchedulePanel
 * Floating dropdown for applying bulk schedule to reels.
 * Extracted from ReelEditor render method.
 */
class ReelGroupSchedulePanel extends React.Component {
  render() {
    var props = this.props;
    var groupScheduleType = props.groupScheduleType;
    var groupFirstPostTime = props.groupFirstPostTime;
    var minScheduleTime = props.minScheduleTime;
    var onApply = props.onApply;
    var onTypeChange = props.onTypeChange;
    var onFirstPostTimeChange = props.onFirstPostTimeChange;

    return (
      <div className="absolute top-14 right-6 w-72 bg-white border border-slate-200 rounded-lg shadow-2xl z-50 p-4">
        <div className="space-y-2 mb-3">
          {SCHEDULE_OPTIONS.map(function (opt) {
            return (
              <label
                key={opt.value}
                className="flex items-center gap-2 text-sm cursor-pointer text-slate-700 hover:text-blue-600"
              >
                <input
                  type="radio"
                  name="groupSchedule"
                  value={opt.value}
                  checked={groupScheduleType === opt.value}
                  onChange={onTypeChange}
                  className="rounded-full bg-slate-100 border-slate-300"
                />
                {opt.label}
              </label>
            );
          })}
        </div>
        {groupScheduleType !== 'draft' && (
          <div className="space-y-2 border-t border-slate-200 pt-3">
            <p className="text-xs text-slate-500">
              Select time for first post
            </p>
            <input
              type="datetime-local"
              value={groupFirstPostTime || ''}
              min={minScheduleTime}
              onChange={onFirstPostTimeChange}
              className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded text-sm text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>
        )}
        <button
          onClick={onApply}
          className="w-full mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors"
        >
          Apply to All
        </button>
      </div>
    );
  }
}

export default ReelGroupSchedulePanel;
