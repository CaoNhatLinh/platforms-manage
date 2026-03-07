import { createPortal } from "react-dom";
import {
  HiArrowPath,
  HiArrowUpOnSquare,
  HiDocumentArrowDown,
  HiPause,
  HiPlay,
  HiRectangleStack,
  HiShare,
} from "react-icons/hi2";
import { MdAutoAwesomeMotion } from "react-icons/md";

const PostActionsMenu = ({
  post,
  isOpen,
  onClose,
  position = { top: 0, left: 0 },
  onPublishNow,
  onPause,
  onResume,
  onDuplicate,
  onMoveToDraft,
  onReshare,
  onMultiSchedule,
  loadingStates = {},
}) => {
  if (!isOpen || !post) return null;

  const isScheduled =
    post.status === "scheduled" || post.status === "SCHEDULED";
  const isPaused = post.status === "paused" || post.status === "PAUSED";
  const isScheduledOrPaused = isScheduled || isPaused;

  const handleAction = (action) => (e) => {
    e.stopPropagation();
    if (action) {
      action(post);
    }
    onClose?.();
  };

  const handleStopPropagation = (e) => {
    e.stopPropagation();
  };

  return createPortal(
    <>
      <div className="fixed inset-0 z-[9998]" onClick={onClose} />
      <div
        className="fixed z-[9999] bg-white rounded-xl shadow-2xl border border-slate-100 py-1.5 min-w-[220px] animate-in fade-in zoom-in-95 duration-150 origin-top-right ring-1 ring-black/5"
        style={{ top: position.top, left: position.left }}
        onClick={handleStopPropagation}
      >
        {isScheduledOrPaused && (
          <>
            <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 text-xs font-bold text-slate-500 uppercase tracking-wider">
              Scheduling
            </div>
            <div className="p-1">
              {onMultiSchedule && (
                <button
                  onClick={handleAction(onMultiSchedule)}
                  className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 rounded-md flex items-center gap-3 transition-colors"
                >
                  <HiRectangleStack size={18} className="text-slate-400" />
                  Multi-Schedule
                </button>
              )}
              {onPublishNow && (
                <button
                  onClick={handleAction(onPublishNow)}
                  disabled={loadingStates.publishNow}
                  className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-green-50 hover:text-green-700 rounded-md flex items-center gap-3 disabled:opacity-50 transition-colors"
                >
                  {loadingStates.publishNow ? (
                    <HiArrowPath
                      size={18}
                      className="text-green-500 animate-spin"
                    />
                  ) : (
                    <HiArrowUpOnSquare size={18} className="text-slate-400" />
                  )}
                  Publish Now
                </button>
              )}
              {isPaused && onResume && (
                <button
                  onClick={handleAction(onResume)}
                  disabled={loadingStates.pauseResume}
                  className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-green-50 hover:text-green-700 rounded-md flex items-center gap-3 disabled:opacity-50 transition-colors"
                >
                  {loadingStates.pauseResume ? (
                    <HiArrowPath
                      size={18}
                      className="text-green-500 animate-spin"
                    />
                  ) : (
                    <HiPlay size={18} className="text-slate-400" />
                  )}
                  Resume
                </button>
              )}
              {isScheduled && onPause && (
                <button
                  onClick={handleAction(onPause)}
                  disabled={loadingStates.pauseResume}
                  className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-amber-50 hover:text-amber-700 rounded-md flex items-center gap-3 disabled:opacity-50 transition-colors"
                >
                  {loadingStates.pauseResume ? (
                    <HiArrowPath
                      size={18}
                      className="text-amber-500 animate-spin"
                    />
                  ) : (
                    <HiPause size={18} className="text-slate-400" />
                  )}
                  Pause
                </button>
              )}
            </div>
          </>
        )}

        <div className="px-3 py-2 bg-slate-50 border-y border-slate-100 text-xs font-bold text-slate-500 uppercase tracking-wider">
          Management
        </div>
        <div className="p-1">
          {onDuplicate && (
            <button
              onClick={handleAction(onDuplicate)}
              className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 rounded-md flex items-center gap-3 transition-colors"
            >
              <MdAutoAwesomeMotion size={18} className="text-slate-400" />
              Duplicate post
            </button>
          )}
          {onMoveToDraft && (
            <button
              onClick={handleAction(onMoveToDraft)}
              disabled={loadingStates.moveToDraft}
              className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 rounded-md flex items-center gap-3 disabled:opacity-50 transition-colors"
            >
              {loadingStates.moveToDraft ? (
                <HiArrowPath
                  size={18}
                  className="text-slate-400 animate-spin"
                />
              ) : (
                <HiDocumentArrowDown size={18} className="text-slate-400" />
              )}
              Move to Drafts
            </button>
          )}
          {!isScheduledOrPaused && onReshare && (
            <button
              onClick={handleAction(onReshare)}
              className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 rounded-md flex items-center gap-3 transition-colors"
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

export default PostActionsMenu;
