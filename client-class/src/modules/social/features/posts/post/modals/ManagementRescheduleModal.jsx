import React from "react";
import { HiClock } from "react-icons/hi2";
import { Button } from "../../../shared/ui";
import { format } from "date-fns";
import { DATE_FORMATS } from '../../../../constants/dateFormats';
import ModalWrapper from "../../../shared/ui/ModalWrapper";

const RescheduleModal = ({
  isOpen,
  onClose,
  rescheduleDate,
  rescheduleTime,
  onDateChange,
  onTimeChange,
  onConfirm,
  isLoading
}) => {
  if (!isOpen) return null;

  const title = (
    <div className="flex items-center gap-4">
      <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
        <HiClock className="w-6 h-6" />
      </div>
      <div>
        <div className="text-lg font-bold text-slate-900">Reschedule Post</div>
        <p className="text-xs text-slate-500">Pick a new date and time for this post.</p>
      </div>
    </div>
  );

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      backdrop="blur"
      title={title}
      closeOnBackdrop
    >
        <div className="p-8">
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-slate-600 ml-1">
                  Date
                </label>
                <input
                  type="date"
                  value={rescheduleDate}
                  onChange={onDateChange}
                  min={new Date().toISOString().split("T")[0]}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-slate-900/5 focus:border-slate-900 outline-none transition-all"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-slate-600 ml-1">
                  Time
                </label>
                <input
                  type="time"
                  value={rescheduleTime}
                  onChange={onTimeChange}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-slate-900/5 focus:border-slate-900 outline-none transition-all"
                />
              </div>
            </div>

            {rescheduleDate && rescheduleTime && (
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-3">
                <div className="w-10 h-10 bg-white rounded-lg shadow-sm flex items-center justify-center text-indigo-600 flex-shrink-0">
                  <HiClock className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-medium text-slate-400">
                    Scheduled for
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {format(
                      new Date(`${rescheduleDate}T${rescheduleTime}`),
                      DATE_FORMATS.WEEKDAY_DATETIME,
                    )}
                  </span>
                </div>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-50">
            <Button
              onClick={onClose}
              variant="ghost"
              className="rounded-full px-6 text-slate-500"
            >
              Cancel
            </Button>
            <Button
              onClick={onConfirm}
              disabled={isLoading || !rescheduleDate || !rescheduleTime}
              className="rounded-full px-8 bg-slate-900 text-white font-bold disabled:opacity-50"
            >
              {isLoading && (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              )}
              Confirm Schedule
            </Button>
          </div>
        </div>
    </ModalWrapper>
  );
};

export default RescheduleModal;
