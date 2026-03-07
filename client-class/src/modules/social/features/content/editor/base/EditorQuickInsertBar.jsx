import React from "react";
import EmojiPicker from "emoji-picker-react";
import {
  HiCommandLine,
  HiDocumentText,
  HiFaceSmile,
  HiHashtag,
} from "react-icons/hi2";
import { cn } from "../../../../utils/uiUtils";

const EMOJI_PICKER_WIDTH = 300;
const EMOJI_PICKER_HEIGHT = 400;

const EditorQuickInsertBar = ({
  showHashtagManager,
  showCaptionTemplateManager,
  showEmojiPicker,
  onToggleHashtag,
  onToggleCaptionTemplate,
  onToggleEmoji,
  onOpenPlaceholder,
  onEmojiClick,
}) => (
  <div className="absolute bottom-3 right-4 flex items-center gap-2 z-10">
    <div className="relative">
      <button
        onClick={onOpenPlaceholder}
        className="p-2 rounded-md transition-all text-text-muted hover:bg-secondary/10 hover:text-slate-900"
        title="Insert Variable"
      >
        <HiCommandLine size={20} />
      </button>
    </div>
    <div className="relative">
      <button
        onClick={onToggleHashtag}
        className={cn(
          "p-2 rounded-md transition-all",
          showHashtagManager
            ? "bg-slate-100 text-slate-900 ring-2 ring-slate-900/10"
            : "text-text-muted hover:bg-secondary/10 hover:text-slate-900",
        )}
        title="Hashtag Manager"
      >
        <HiHashtag size={20} />
      </button>
    </div>
    <div className="relative">
      <button
        onClick={onToggleCaptionTemplate}
        className={cn(
          "p-2 rounded-md transition-all",
          showCaptionTemplateManager
            ? "bg-slate-100 text-slate-900 ring-2 ring-slate-900/10"
            : "text-text-muted hover:bg-secondary/10 hover:text-slate-900",
        )}
        title="Caption Templates"
      >
        <HiDocumentText size={20} />
      </button>
    </div>
    <div className="relative">
      <button
        onClick={onToggleEmoji}
        className={cn(
          "p-2 rounded-md transition-all",
          showEmojiPicker
            ? "bg-slate-100 text-slate-900 ring-2 ring-slate-900/10"
            : "text-text-muted hover:bg-secondary/10 hover:text-slate-900",
        )}
        title="Add Emoji"
      >
        <HiFaceSmile size={20} />
      </button>
      {showEmojiPicker && (
        <div className="absolute bottom-10 right-0 z-50 shadow-xl rounded-lg">
          <EmojiPicker
            onEmojiClick={onEmojiClick}
            width={EMOJI_PICKER_WIDTH}
            height={EMOJI_PICKER_HEIGHT}
          />
        </div>
      )}
    </div>
  </div>
);

export default EditorQuickInsertBar;
