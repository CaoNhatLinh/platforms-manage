import React from "react";
import { createPortal } from "react-dom";
import {
  HiArrowPath,
  HiArrowUpOnSquare,
  HiPlay,
  HiPause,
  HiDocumentArrowDown,
  HiShare,
  HiEllipsisHorizontal,
  HiTrash,
} from "react-icons/hi2";
import { MdAutoAwesomeMotion } from "react-icons/md";

// Helper for conditional classes
const ActionButton = ({
  onClick,
  disabled,
  loading,
  icon: IconComponent,
  loadingIcon: LoadingIconComponent,
  label,
  colorClass = "text-slate-700 hover:bg-slate-50",
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`w-full px-3 py-2 text-left text-sm rounded-md flex items-center gap-3 disabled:opacity-50 transition-colors ${colorClass}`}
  >
    {loading && LoadingIconComponent ? (
      <LoadingIconComponent size={18} className="animate-spin" />
    ) : IconComponent ? (
      <IconComponent size={18} className="text-slate-400" />
    ) : null}
    {label}
  </button>
);

export const PostActionsMenu = ({
  isOpen,
  onClose,
  position,
  displayPost,
  onPublishNow,
  publishNowLoading,
  onPauseResume,
  pauseResumeLoading,
  onDuplicate,
  onMoveToDraft,
  moveToDraftLoading,
  onReshare,
}) => {
  if (!isOpen) return null;

  const isPaused = displayPost.status?.toLowerCase() === "paused";
  const isScheduledOrPaused = [
    "scheduled",
    "SCHEDULED",
    "paused",
    "PAUSED",
  ].includes(displayPost.status);
  const canDuplicate = true; // Allow duplication for all posts (Published, Scheduled, Failed, etc)

  return createPortal(
    <>
      <div className="fixed inset-0 z-[9998]" onClick={onClose} />
      <div
        className="fixed z-[9999] bg-white rounded-xl shadow-2xl border border-slate-100 py-1.5 min-w-[220px] animate-in fade-in zoom-in-95 duration-150 origin-top-right ring-1 ring-black/5"
        style={{
          top: position.top,
          left: position.left,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ═══ Scheduling Section ═══ */}
        {isScheduledOrPaused && (
          <>
            <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 text-xs font-bold text-slate-500 uppercase tracking-wider">
              Scheduling
            </div>

            <div className="p-1">
              <ActionButton
                onClick={onPublishNow}
                disabled={publishNowLoading}
                loading={publishNowLoading}
                icon={HiArrowUpOnSquare}
                loadingIcon={HiArrowPath}
                label="Publish Now"
                colorClass="text-slate-700 hover:bg-green-50 hover:text-green-700"
              />
              <ActionButton
                onClick={onPauseResume}
                disabled={pauseResumeLoading}
                loading={pauseResumeLoading}
                icon={isPaused ? HiPlay : HiPause}
                loadingIcon={HiArrowPath}
                label={isPaused ? "Resume" : "Pause"}
                colorClass="text-slate-700 hover:bg-amber-50 hover:text-amber-700"
              />
            </div>
          </>
        )}

        {/* ═══ Management Section ═══ */}
        <div className="px-3 py-2 bg-slate-50 border-y border-slate-100 text-xs font-bold text-slate-500 uppercase tracking-wider">
          Management
        </div>
        <div className="p-1">
          {/* Duplicate - For all posts */}
          {canDuplicate && (
            <button
              onClick={() => {
                onClose();
                onDuplicate && onDuplicate(displayPost);
              }}
              className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 rounded-md flex items-center gap-3 transition-colors"
            >
              <MdAutoAwesomeMotion size={18} className="text-slate-400" />
              Duplicate post
            </button>
          )}

          <ActionButton
            onClick={onMoveToDraft}
            disabled={moveToDraftLoading}
            loading={moveToDraftLoading}
            icon={HiDocumentArrowDown}
            loadingIcon={HiArrowPath}
            label="Move to Drafts"
          />

          {!isScheduledOrPaused && (
            <button
              onClick={() => {
                onClose();
                onReshare && onReshare(displayPost);
              }}
              className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 rounded-md flex items-center gap-3 transition-colors"
            >
              <HiShare size={18} className="text-slate-400" />
              Reshare to story
            </button>
          )}
        </div>
      </div>
    </>,
    document.body,
  );
};
