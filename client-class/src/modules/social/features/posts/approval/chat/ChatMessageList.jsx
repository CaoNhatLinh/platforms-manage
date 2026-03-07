import React, { Component } from 'react';

import { format } from 'date-fns';
import { DATE_FORMATS } from '../../../../constants/dateFormats';
import {
  HiArrowPath,
  HiCheckCircle,
  HiClock,
  HiExclamationTriangle,
  HiFaceSmile,
  HiPaperAirplane,
  HiPaperClip,
  HiPencilSquare,
  HiTrash,
  HiXCircle,
  HiXMark,
} from 'react-icons/hi2';

import AccountAvatar from '../../../accounts/account/AccountAvatar';
import EmojiReactionPicker from './EmojiReactionPicker';
import { formatFileSize } from '../../../../utils/formatters';
import { parseMentions } from '../../../../utils/mentionUtils';

var ACTION_ICONS = {
  APPROVED: {
    icon: HiCheckCircle,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    label: 'approved',
  },
  ESCALATED: {
    icon: HiExclamationTriangle,
    color: 'text-red-600',
    bg: 'bg-red-50',
    label: 'escalated for management review',
  },
  EXPIRED: {
    icon: HiExclamationTriangle,
    color: 'text-red-600',
    bg: 'bg-red-50',
    label: 'approval deadline expired',
  },
  MISSED_DEADLINE: {
    icon: HiExclamationTriangle,
    color: 'text-orange-600',
    bg: 'bg-orange-50',
    label: 'missed approval deadline',
  },
  POST_EDITED: {
    icon: HiPencilSquare,
    color: 'text-slate-600',
    bg: 'bg-slate-50',
    label: 'edited post',
  },
  REJECTED: {
    icon: HiXCircle,
    color: 'text-rose-600',
    bg: 'bg-rose-50',
    label: 'rejected',
  },
  REVISION_REQUESTED: {
    icon: HiArrowPath,
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    label: 'requested revisions',
  },
  REVISION_SUBMITTED: {
    icon: HiPaperAirplane,
    color: 'text-violet-600',
    bg: 'bg-violet-50',
    label: 'submitted revisions',
  },
  SUBMITTED: {
    icon: HiClock,
    color: 'text-amber-600',
    bg: 'bg-amber-50',
    label: 'submitted for approval',
  },
};

var isValidDate = function (d) {
  return d instanceof Date && !isNaN(d.valueOf());
};

/**
 * ChatMessageList
 * Renders the approval chat comments list including action comments,
 * text comments with mentions, reactions, inline edit, and date separators.
 *
 * Props:
 * - comments: Array
 * - currentUserId: string
 * - editingId: string|null
 * - editText: string
 * - reactions: Map
 * - activeReactionCommentId: string|null
 * - selectedFile: File|null
 * - onToggleReactionPicker(commentId)
 * - onReaction(commentId, emoji)
 * - onStartEdit(commentId, text)
 * - onCancelEdit()
 * - onSaveEdit()
 * - onDelete(commentId)
 * - onEditTextChange(e)
 * - onEmojiSelect(emoji)
 * - onCloseReactionPicker()
 * - onRemoveFile()
 */
class ChatMessageList extends Component {
  handleToggleReactionPickerClick = (e) => {
    var commentId = e.currentTarget.dataset.commentId;
    this.props.onToggleReactionPicker(commentId);
  };

  handleReactionClick = (e) => {
    var commentId = e.currentTarget.dataset.commentId;
    var emoji = e.currentTarget.dataset.emoji;
    this.props.onReaction(commentId, emoji);
  };

  handleStartEditClick = (e) => {
    var commentId = e.currentTarget.dataset.commentId;
    var comment = this.props.comments.find(function (c) { return c.id === commentId; });
    if (!comment) return;
    this.props.onStartEdit(commentId, comment.text);
  };

  handleDeleteClick = (e) => {
    var commentId = e.currentTarget.dataset.commentId;
    this.props.onDelete(commentId);
  };

  renderTextWithMentions(text) {
    if (!text) return null;
    var currentUserId = this.props.currentUserId;
    var segments = parseMentions(text);

    return segments.map(function (segment, index) {
      var baseKey = segment.type + '-' + index;
      if (segment.type === 'text')
        return <span key={baseKey}>{segment.text}</span>;

      var isSelf = segment.userId === currentUserId;
      var baseClass =
        'inline-flex items-baseline px-1.5 py-0.5 rounded-md font-medium text-[13px] transition-all duration-200 cursor-default mx-0.5 shadow-sm';
      var colorClass = isSelf
        ? 'bg-gradient-to-r from-amber-50 to-orange-50 text-amber-700 ring-1 ring-amber-200/60 hover:ring-amber-300'
        : 'bg-gradient-to-r from-indigo-50 to-blue-50 text-indigo-700 ring-1 ring-indigo-200/60 hover:ring-indigo-300';

      return (
        <span
          key={baseKey + '-' + (segment.userId || segment.userName)}
          className={baseClass + ' ' + colorClass}
          title={isSelf ? 'You' : segment.userName}
        >
          <span className="opacity-70 mr-0.5">@</span>
          {segment.userName}
        </span>
      );
    });
  }

  renderActionComment(comment) {
    var cfg =
      ACTION_ICONS[comment.action || 'SUBMITTED'] || ACTION_ICONS.SUBMITTED;
    var Icon = cfg.icon;

    return (
      <div
        key={comment.id}
        className={'flex items-center justify-center gap-2 py-3 mb-2 ' + cfg.bg + ' rounded-lg mx-4'}
      >
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <Icon className={'w-4 h-4 ' + cfg.color} />
          <span className="font-medium text-slate-700">{comment.userName}</span>
          <span>{cfg.label}</span>
          <span className="text-slate-400">
            • {format(new Date(comment.createdAt), DATE_FORMATS.TIME_24H)}
          </span>
        </div>
      </div>
    );
  }

  renderTextComment(comment) {
    var props = this.props;
    var currentUserId = props.currentUserId;
    var editingId = props.editingId;
    var editText = props.editText;
    var reactions = props.reactions;
    var activeReactionCommentId = props.activeReactionCommentId;
    var isOwn = comment.userId === currentUserId;
    var isEditing = editingId === comment.id;
    var commentReactions = reactions.get(comment.id) || [];
    var showReactionPicker = activeReactionCommentId === comment.id;

    return (
      <div
        key={comment.id}
        className={'flex gap-3 px-1 py-1 group ' + (isOwn ? 'flex-row-reverse' : '')}
      >
        {!isOwn && (
          <div className="flex-shrink-0 mt-1">
            <AccountAvatar
              name={comment.userName}
              src={comment.userAvatar}
              size="xs"
              showBorder={false}
            />
          </div>
        )}

        <div
          className={'max-w-[85%] ' + (isOwn ? 'items-end' : 'items-start') + ' flex flex-col'}
        >
          <div
            className={'flex items-center gap-2 mb-1 px-1 ' + (isOwn ? 'flex-row-reverse' : '')}
          >
            {!isOwn && (
              <span className="text-xs font-medium text-slate-700">
                {comment.userName}
              </span>
            )}
            <span className="text-[10px] text-slate-400">
              {comment.createdAt
                ? format(new Date(comment.createdAt), DATE_FORMATS.TIME_24H)
                : ''}
            </span>
          </div>

          {isEditing ? (
            <div className="flex flex-col gap-2 min-w-[240px] bg-slate-50 p-2 rounded-lg border border-slate-200">
              <textarea
                value={editText}
                onChange={props.onEditTextChange}
                className="w-full px-2 py-1.5 text-sm bg-white border border-slate-200 rounded focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 resize-none"
                rows={2}
              />
              <div className="flex gap-2 justify-end">
                <button
                  onClick={props.onCancelEdit}
                  className="px-2 py-1 text-xs text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  onClick={props.onSaveEdit}
                  className="px-3 py-1 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded"
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <div className="relative group/bubble">
              <div
                className={
                  'px-3 py-2 rounded-2xl text-sm leading-snug whitespace-pre-wrap ' +
                  (isOwn
                    ? 'bg-indigo-50 text-indigo-900 rounded-tr-sm border border-indigo-100/50'
                    : 'bg-white border border-slate-100 text-slate-800 rounded-tl-sm shadow-sm')
                }
              >
                {this.renderTextWithMentions(comment.text)}
                {comment.isEdited && (
                  <span className="text-sm ml-1.5 opacity-60 italic">
                    (edited)
                  </span>
                )}
              </div>

              {commentReactions.length > 0 && (
                <div
                  className={'flex items-center gap-1 mt-1 ' + (isOwn ? 'justify-end' : 'justify-start')}
                >
                  {commentReactions.map((r) => (
                    <button
                      key={r.emoji}
                      onClick={this.handleReactionClick}
                      data-comment-id={comment.id}
                      data-emoji={r.emoji}
                      className={
                        'inline-flex items-center gap-0.5 px-1.5 py-0.5 text-xs rounded-full border transition-colors ' +
                        (r.userReacted
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100')
                      }
                    >
                      <span>{r.emoji}</span>
                      <span className="font-medium">{r.count}</span>
                    </button>
                  ))}
                </div>
              )}

              <div
                className={
                  'absolute top-1/2 -translate-y-1/2 ' +
                  (isOwn ? 'right-full mr-1' : 'left-full ml-1') +
                  ' opacity-0 group-hover/bubble:opacity-100 transition-opacity flex items-center gap-0.5'
                }
              >
                <button
                  onClick={this.handleToggleReactionPickerClick}
                  data-comment-id={comment.id}
                  className="p-1 text-slate-400 hover:text-amber-500 transition-colors"
                  title="React"
                >
                  <HiFaceSmile className="w-3.5 h-3.5" />
                </button>
                {isOwn && comment.type === 'TEXT' && (
                  <>
                    <button
                      onClick={this.handleStartEditClick}
                      data-comment-id={comment.id}
                      className="p-1 text-slate-400 hover:text-indigo-600 transition-colors"
                      title="Edit"
                    >
                      <HiPencilSquare className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={this.handleDeleteClick}
                      data-comment-id={comment.id}
                      className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                      title="Delete"
                    >
                      <HiTrash className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>

              {showReactionPicker && (
                <div
                  className={'absolute bottom-full mb-1 ' + (isOwn ? 'right-0' : 'left-0') + ' z-10'}
                >
                  <EmojiReactionPicker
                    onSelect={props.onEmojiSelect}
                    onClose={props.onCloseReactionPicker}
                    reactions={commentReactions.map(function (r) {
                      return Object.assign({}, r, { hasReacted: r.userReacted });
                    })}
                    compact
                    inline
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  renderDateSeparator(date) {
    return (
      <div className="flex items-center justify-center my-6">
        <span className="text-[10px] font-medium text-slate-300">
          {format(date, DATE_FORMATS.LONG_DATE)}
        </span>
      </div>
    );
  }

  renderFilePreview() {
    var selectedFile = this.props.selectedFile;
    if (!selectedFile) return null;

    return (
      <div className="flex items-center gap-2 mb-2 px-2 py-1.5 bg-indigo-50 rounded-lg text-sm text-indigo-700">
        <HiPaperClip className="w-4 h-4 flex-shrink-0" />
        <span className="truncate flex-1">{selectedFile.name}</span>
        <span className="text-xs text-indigo-400 flex-shrink-0">
          {formatFileSize(selectedFile.size)}
        </span>
        <button
          onClick={this.props.onRemoveFile}
          className="p-0.5 rounded hover:bg-indigo-100 text-indigo-400 hover:text-indigo-600 flex-shrink-0"
        >
          <HiXMark className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  render() {
    var comments = this.props.comments;
    var seenKeys = new Set();

    return (
      <>
        {comments.map(function (comment, index) {
          if (comment.isDeleted) return null;

          var key = comment.id != null ? comment.id : 'comment-' + index;
          if (seenKeys.has(key)) {
            console.warn('[ChatMessageList] duplicate comment key', key, 'at index', index);
          }
          seenKeys.add(key);

          var prev = comments[index - 1];
          var currentDate = comment.createdAt ? new Date(comment.createdAt) : null;
          var prevDate = prev && prev.createdAt ? new Date(prev.createdAt) : null;
          var showDateSeparator =
            index === 0 ||
            (isValidDate(prevDate) &&
              isValidDate(currentDate) &&
              prevDate.getDate() !== currentDate.getDate());
          var isAction = comment.type === 'ACTION' || comment.type === 'SYSTEM';

          return (
            <React.Fragment key={seenKeys.has(key) ? key + '-' + index : key}>
              {showDateSeparator &&
                isValidDate(currentDate) &&
                this.renderDateSeparator(currentDate)}
              {isAction
                ? this.renderActionComment(comment)
                : this.renderTextComment(comment)}
            </React.Fragment>
          );
        }.bind(this))}
      </>
    );
  }
}

export default ChatMessageList;
