import React, { Component, createRef } from "react";
import { format } from "date-fns";
import { toast } from "react-hot-toast";
import {
  HiArrowPath,
  HiCheckCircle,
  HiChevronUp,
  HiClock,
  HiExclamationTriangle,
  HiFaceSmile,
  HiPaperAirplane,
  HiPaperClip,
  HiPencilSquare,
  HiTrash,
  HiX,
  HiXCircle,
} from "react-icons/hi2";

import AccountAvatar from "@/shared/components/ui/AccountAvatar";
import EmojiReactionPicker from "@/shared/components/ui/EmojiReactionPicker";
import LoadingSpinner from "@/shared/components/ui/LoadingSpinner";
import MentionInput from "@/shared/components/ui/MentionInput";
import QuickReplyMenu from "@/shared/components/ui/QuickReplyMenu";
import { approvalService } from "@/shared/services/approvalService";
import { socketService } from "@/shared/services/socketService";
import { formatFileSize } from "@/shared/utils/formatters";
import { logError } from "@/shared/utils/logger";
import { parseMentions } from "@/shared/utils/mentionUtils";

const ACTION_ICONS = {
  APPROVED: {
    icon: HiCheckCircle,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    label: "approved",
  },
  ESCALATED: {
    icon: HiExclamationTriangle,
    color: "text-red-600",
    bg: "bg-red-50",
    label: "escalated for management review",
  },
  EXPIRED: {
    icon: HiExclamationTriangle,
    color: "text-red-600",
    bg: "bg-red-50",
    label: "approval deadline expired",
  },
  MISSED_DEADLINE: {
    icon: HiExclamationTriangle,
    color: "text-orange-600",
    bg: "bg-orange-50",
    label: "missed approval deadline",
  },
  POST_EDITED: {
    icon: HiPencilSquare,
    color: "text-slate-600",
    bg: "bg-slate-50",
    label: "edited post",
  },
  REJECTED: {
    icon: HiXCircle,
    color: "text-rose-600",
    bg: "bg-rose-50",
    label: "rejected",
  },
  REVISION_REQUESTED: {
    icon: HiArrowPath,
    color: "text-blue-600",
    bg: "bg-blue-50",
    label: "requested revisions",
  },
  REVISION_SUBMITTED: {
    icon: HiPaperAirplane,
    color: "text-violet-600",
    bg: "bg-violet-50",
    label: "submitted revisions",
  },
  SUBMITTED: {
    icon: HiClock,
    color: "text-amber-600",
    bg: "bg-amber-50",
    label: "submitted for approval",
  },
};

const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;
const PAGE_SIZE = 30;
const SCROLL_DELAY_MS = 100;
const SCROLL_OBSERVER_THRESHOLD = 0.1;
const MENTION_TOAST_DURATION = 4000;

const isValidDate = (d) => d instanceof Date && !isNaN(d.valueOf());

const parseCreatedAt = (raw) => {
  if (!raw) return null;
  const d = new Date(raw);
  return isValidDate(d) ? d.toISOString() : null;
};

const normalizeComment = (cRaw) => {
  const c = cRaw.props || cRaw;
  return {
    id: c.id?.value || c.id,
    userId: c.userId,
    userName: c.userName,
    userAvatar: c.userAvatar,
    text: c.text,
    type: c.type,
    action: c.action,
    mentions: c.mentions || [],
    isEdited: c.isEdited,
    isDeleted: !!c.deletedAt,
    createdAt: parseCreatedAt(c.createdAt),
  };
};

const buildOptimisticComment = (userId, text, mentions, selectedFile) => ({
  id: `optimistic-${Date.now()}`,
  userId,
  userName: "You",
  text,
  type: "TEXT",
  mentions,
  attachments: selectedFile
    ? [
        {
          name: selectedFile.name,
          type: selectedFile.type.startsWith("image") ? "image" : "file",
        },
      ]
    : [],
  createdAt: new Date().toISOString(),
  _optimistic: true,
});

class ApprovalChatPanel extends Component {
  constructor(props) {
    super(props);
    this.state = {
      comments: [],
      loading: true,
      loadingMore: false,
      sending: false,
      text: "",
      mentions: [],
      editingId: null,
      editText: "",
      error: null,
      hasMore: false,
      oldestDate: null,
      participants: [],
      reactions: new Map(),
      templates: [],
      activeReactionCommentId: null,
      selectedFile: null,
    };
    this.messagesEndRef = createRef();
    this.messagesTopRef = createRef();
    this.scrollContainerRef = createRef();
    this.inputRef = createRef();
    this.fileInputRef = createRef();
    this.socketUnsubs = [];
    this.observerRef = null;
  }

  componentDidMount() {
    this.loadComments();
    this.loadParticipants();
    this.loadTemplates();
    this.setupSocket();
    this.setupScrollObserver();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.postId !== this.props.postId) {
      this.cleanupSocket();
      this.cleanupScrollObserver();
      this.loadComments();
      this.loadParticipants();
      this.loadTemplates();
      this.setupSocket();
      this.setupScrollObserver();
    }
  }

  componentWillUnmount() {
    this.cleanupSocket();
    this.cleanupScrollObserver();
  }

  setupSocket = () => {
    const unsub1 = socketService.onApprovalNewComment((data) => {
      if (data.postId !== this.props.postId) return;
      this.setState((prev) => {
        const exists = prev.comments.some(
          (c) =>
            c.id === data.comment?.id ||
            (c._optimistic &&
              c.text === data.comment?.text &&
              c.userId === data.comment?.userId),
        );
        if (exists) return null;
        return {
          comments: [
            ...prev.comments,
            {
              id: data.comment.id,
              userId: data.comment.userId,
              userName: data.comment.userName,
              userAvatar: data.comment.userAvatar,
              text: data.comment.text,
              type: data.comment.type,
              mentions: data.comment.mentions || [],
              createdAt: data.comment.createdAt,
            },
          ],
        };
      }, this.scrollToBottom);
    });

    const unsub2 = socketService.onApprovalCommentUpdated((data) => {
      if (data.postId !== this.props.postId) return;
      this.setState((prev) => ({
        comments: prev.comments.map((c) =>
          c.id === data.commentId
            ? { ...c, text: data.text, isEdited: true }
            : c,
        ),
      }));
    });

    const unsub3 = socketService.onApprovalCommentDeleted((data) => {
      if (data.postId !== this.props.postId) return;
      this.setState((prev) => ({
        comments: prev.comments.filter((c) => c.id !== data.commentId),
      }));
    });

    const unsub4 = socketService.onMention?.((data) => {
      if (
        data.postId === this.props.postId &&
        data.mentionedUserId === this.props.currentUserId
      ) {
        toast(`${data.mentionerName || "Someone"} mentioned you`, {
          icon: "🔔",
          duration: MENTION_TOAST_DURATION,
        });
      }
    });

    this.socketUnsubs = [unsub1, unsub2, unsub3, unsub4].filter(Boolean);
  };

  cleanupSocket = () => {
    this.socketUnsubs.forEach(
      (unsub) => typeof unsub === "function" && unsub(),
    );
    this.socketUnsubs = [];
  };

  setupScrollObserver = () => {
    if (
      !this.messagesTopRef.current ||
      typeof IntersectionObserver === "undefined"
    )
      return;
    this.observerRef = new IntersectionObserver(
      ([entry]) => {
        if (
          entry.isIntersecting &&
          this.state.hasMore &&
          !this.state.loadingMore
        ) {
          this.loadMoreComments();
        }
      },
      { threshold: SCROLL_OBSERVER_THRESHOLD },
    );
    this.observerRef.observe(this.messagesTopRef.current);
  };

  cleanupScrollObserver = () => {
    if (!this.observerRef) return;
    this.observerRef.disconnect();
    this.observerRef = null;
  };

  loadComments = async () => {
    const { postId } = this.props;
    if (!postId) return;

    this.setState({ loading: true, error: null });
    try {
      const result = await approvalService.getComments(postId, {
        limit: PAGE_SIZE,
      });
      if (!result?.success) {
        this.setState({ comments: [], loading: false, hasMore: false });
        return;
      }
      const rawComments = result.data?.comments || result.comments || [];
      this.setState(
        {
          comments: rawComments.map(normalizeComment),
          loading: false,
          hasMore: result.data?.hasMore ?? result.hasMore ?? false,
          oldestDate: result.data?.oldestDate ?? result.oldestDate ?? null,
        },
        () => {
          this.scrollToBottom();
          this.markAsRead();
        },
      );
    } catch (err) {
      logError("ApprovalChatPanel.loadComments", err);
      this.setState({ loading: false, error: "Failed to load comments" });
    }
  };

  loadParticipants = async () => {
    const { postId } = this.props;
    if (!postId) return;
    try {
      const result = await approvalService.getParticipants({ postId });
      if (result?.success) {
        this.setState({
          participants: result.data?.participants || result.participants || [],
        });
      }
    } catch (err) {
      logError("ApprovalChatPanel.loadParticipants", err);
    }
  };

  loadTemplates = async () => {
    try {
      const result = await approvalService.getTemplates();
      if (result?.success) {
        this.setState({
          templates: result.data?.templates || result.templates || [],
        });
      }
    } catch (err) {
      logError("ApprovalChatPanel.loadTemplates", err);
    }
  };

  markAsRead = async () => {
    const { postId, currentUserId } = this.props;
    const { comments } = this.state;
    if (!postId || !currentUserId) return;
    try {
      const lastComment = comments[comments.length - 1];
      await approvalService.markAsRead({
        postId,
        lastCommentId: lastComment?.id || "initial",
      });
    } catch (err) {
      logError("ApprovalChatPanel.markAsRead", err);
    }
  };

  handleToggleReaction = async (commentId, emoji) => {
    const { postId } = this.props;

    this.setState((prev) => {
      const newReactions = new Map(prev.reactions);
      const existing = [...(newReactions.get(commentId) || [])];
      const idx = existing.findIndex((r) => r.emoji === emoji);

      if (idx >= 0) {
        const r = { ...existing[idx] };
        r.userReacted = !r.userReacted;
        r.count = r.userReacted ? r.count + 1 : Math.max(0, r.count - 1);
        r.count <= 0 ? existing.splice(idx, 1) : (existing[idx] = r);
      } else {
        existing.push({ emoji, count: 1, userReacted: true });
      }

      newReactions.set(commentId, existing);
      return { reactions: newReactions, activeReactionCommentId: null };
    });

    try {
      const result = await approvalService.toggleReaction({
        commentId,
        postId,
        emoji,
      });
      if (result?.success) {
        this.setState((prev) => {
          const newReactions = new Map(prev.reactions);
          newReactions.set(
            commentId,
            result.data?.summary || result.summary || [],
          );
          return { reactions: newReactions };
        });
      }
    } catch (err) {
      logError("ApprovalChatPanel.handleToggleReaction", err);
      toast.error("Reaction failed");
      this.loadComments();
    }
  };

  handleUseTemplate = (text) => {
    if (!text) return;
    this.setState({ text }, () => this.inputRef.current?.focus?.());
  };

  toggleReactionPicker = (commentId) => {
    this.setState((prev) => ({
      activeReactionCommentId:
        prev.activeReactionCommentId === commentId ? null : commentId,
    }));
  };

  loadMoreComments = async () => {
    const { postId } = this.props;
    const { oldestDate, hasMore, loadingMore } = this.state;
    if (!postId || !hasMore || loadingMore || !oldestDate) return;

    const scrollContainer = this.scrollContainerRef.current;
    const previousScrollHeight = scrollContainer?.scrollHeight || 0;

    this.setState({ loadingMore: true });
    try {
      const result = await approvalService.getComments(postId, {
        limit: PAGE_SIZE,
        before: oldestDate,
      });
      if (!result?.success) {
        this.setState({ loadingMore: false });
        return;
      }
      const rawComments = result.data?.comments || result.comments || [];
      this.setState(
        (prev) => ({
          comments: [...rawComments.map(normalizeComment), ...prev.comments],
          loadingMore: false,
          hasMore: result.data?.hasMore ?? result.hasMore ?? false,
          oldestDate:
            result.data?.oldestDate ?? result.oldestDate ?? prev.oldestDate,
        }),
        () => {
          if (scrollContainer) {
            scrollContainer.scrollTop =
              scrollContainer.scrollHeight - previousScrollHeight;
          }
        },
      );
    } catch (err) {
      logError("ApprovalChatPanel.loadMoreComments", err);
      this.setState({ loadingMore: false });
    }
  };

  scrollToBottom = () => {
    setTimeout(() => {
      this.messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, SCROLL_DELAY_MS);
  };

  handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_ATTACHMENT_SIZE) {
      toast.error(
        `File size exceeds ${MAX_ATTACHMENT_SIZE / (1024 * 1024)}MB limit`,
      );
      e.target.value = "";
      return;
    }
    this.setState({ selectedFile: file });
  };

  handleRemoveFile = () => {
    this.setState({ selectedFile: null });
    if (this.fileInputRef.current) this.fileInputRef.current.value = "";
  };

  handleSend = async () => {
    const { postId, currentUserId } = this.props;
    const { text, mentions = [], selectedFile } = this.state;
    const trimmedText = text.trim();
    if ((!trimmedText && !selectedFile) || !postId) return;

    const mentionIds = (mentions || []).map((m) => m.userId);
    const optimistic = buildOptimisticComment(
      currentUserId,
      trimmedText,
      mentions,
      selectedFile,
    );

    this.setState(
      (prev) => ({
        comments: [...prev.comments, optimistic],
        text: "",
        mentions: [],
        selectedFile: null,
        sending: true,
      }),
      this.scrollToBottom,
    );

    if (this.fileInputRef.current) this.fileInputRef.current.value = "";

    const revertOptimistic = () => {
      this.setState((prev) => ({
        comments: prev.comments.filter((c) => c.id !== optimistic.id),
        text: trimmedText,
        mentions,
        sending: false,
      }));
      toast.error("Failed to send message");
    };

    try {
      const result = await approvalService.addComment(
        postId,
        { text: trimmedText, mentions: mentionIds },
        selectedFile,
      );
      if (!result?.success) {
        revertOptimistic();
        return;
      }
      const realComment = result.data?.comment || result.comment;
      if (realComment) {
        this.setState((prev) => ({
          comments: prev.comments.map((c) =>
            c.id === optimistic.id
              ? {
                  ...c,
                  id: realComment.id,
                  _optimistic: false,
                  attachments: realComment.attachments,
                }
              : c,
          ),
          sending: false,
        }));
      } else {
        this.setState({ sending: false });
      }
    } catch (err) {
      logError("ApprovalChatPanel.handleSend", err);
      revertOptimistic();
    }
  };

  handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      this.handleSend();
    }
  };

  startEdit = (comment) => {
    this.setState({ editingId: comment.id, editText: comment.text });
  };

  cancelEdit = () => {
    this.setState({ editingId: null, editText: "" });
  };

  saveEdit = async () => {
    const { editingId, editText } = this.state;
    if (!editText.trim() || !editingId) return;
    try {
      const result = await approvalService.editComment(editingId, {
        text: editText.trim(),
      });
      if (result?.success) {
        this.setState((prev) => ({
          comments: prev.comments.map((c) =>
            c.id === editingId
              ? { ...c, text: editText.trim(), isEdited: true }
              : c,
          ),
          editingId: null,
          editText: "",
        }));
      }
    } catch (err) {
      logError("ApprovalChatPanel.saveEdit", err);
      toast.error("Failed to edit message");
    }
  };

  handleDelete = async (commentId) => {
    if (!window.confirm("Delete this message?")) return;
    try {
      const result = await approvalService.deleteComment(commentId);
      if (result?.success) {
        this.setState((prev) => ({
          comments: prev.comments.filter((c) => c.id !== commentId),
        }));
      }
    } catch (err) {
      logError("ApprovalChatPanel.handleDelete", err);
      toast.error("Failed to delete message");
    }
  };

  handleMentionInputChange = (newText, newMentions) => {
    this.setState({ text: newText, mentions: newMentions });
  };

  renderActionComment = (comment) => {
    const cfg =
      ACTION_ICONS[comment.action || "SUBMITTED"] || ACTION_ICONS.SUBMITTED;
    const Icon = cfg.icon;

    return (
      <div
        key={comment.id}
        className={`flex items-center justify-center gap-2 py-3 mb-2 ${cfg.bg} rounded-lg mx-4`}
      >
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <Icon className={`w-4 h-4 ${cfg.color}`} />
          <span className="font-medium text-slate-700">{comment.userName}</span>
          <span>{cfg.label}</span>
          <span className="text-slate-400">
            • {format(new Date(comment.createdAt), "HH:mm")}
          </span>
        </div>
      </div>
    );
  };

  renderTextWithMentions = (text) => {
    if (!text) return null;
    const { currentUserId } = this.props;
    const segments = parseMentions(text);

    return segments.map((segment, index) => {
      if (segment.type === "text")
        return <span key={index}>{segment.text}</span>;

      const isSelf = segment.userId === currentUserId;
      const baseClass =
        "inline-flex items-baseline px-1.5 py-0.5 rounded-md font-medium text-[13px] transition-all duration-200 cursor-default mx-0.5 shadow-sm";
      const colorClass = isSelf
        ? "bg-gradient-to-r from-amber-50 to-orange-50 text-amber-700 ring-1 ring-amber-200/60 hover:ring-amber-300"
        : "bg-gradient-to-r from-indigo-50 to-blue-50 text-indigo-700 ring-1 ring-indigo-200/60 hover:ring-indigo-300";

      return (
        <span
          key={index}
          className={`${baseClass} ${colorClass}`}
          title={isSelf ? "You" : segment.userName}
        >
          <span className="opacity-70 mr-0.5">@</span>
          {segment.userName}
        </span>
      );
    });
  };

  renderTextComment = (comment) => {
    const { currentUserId } = this.props;
    const { editingId, editText, reactions, activeReactionCommentId } =
      this.state;
    const isOwn = comment.userId === currentUserId;
    const isEditing = editingId === comment.id;
    const commentReactions = reactions.get(comment.id) || [];
    const showReactionPicker = activeReactionCommentId === comment.id;

    return (
      <div
        key={comment.id}
        className={`flex gap-3 px-1 py-1 group ${isOwn ? "flex-row-reverse" : ""}`}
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
          className={`max-w-[85%] ${isOwn ? "items-end" : "items-start"} flex flex-col`}
        >
          <div
            className={`flex items-center gap-2 mb-1 px-1 ${isOwn ? "flex-row-reverse" : ""}`}
          >
            {!isOwn && (
              <span className="text-xs font-medium text-slate-700">
                {comment.userName}
              </span>
            )}
            <span className="text-[10px] text-slate-400">
              {comment.createdAt
                ? format(new Date(comment.createdAt), "HH:mm")
                : ""}
            </span>
          </div>

          {isEditing ? (
            <div className="flex flex-col gap-2 min-w-[240px] bg-slate-50 p-2 rounded-lg border border-slate-200">
              <textarea
                value={editText}
                onChange={(e) => this.setState({ editText: e.target.value })}
                className="w-full px-2 py-1.5 text-sm bg-white border border-slate-200 rounded focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 resize-none"
                rows={2}
              />
              <div className="flex gap-2 justify-end">
                <button
                  onClick={this.cancelEdit}
                  className="px-2 py-1 text-xs text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  onClick={this.saveEdit}
                  className="px-3 py-1 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded"
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <div className="relative group/bubble">
              <div
                className={`px-3 py-2 rounded-2xl text-sm leading-snug whitespace-pre-wrap ${
                  isOwn
                    ? "bg-indigo-50 text-indigo-900 rounded-tr-sm border border-indigo-100/50"
                    : "bg-white border border-slate-100 text-slate-800 rounded-tl-sm shadow-sm"
                }`}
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
                  className={`flex items-center gap-1 mt-1 ${isOwn ? "justify-end" : "justify-start"}`}
                >
                  {commentReactions.map((r, i) => (
                    <button
                      key={i}
                      onClick={() =>
                        this.handleToggleReaction(comment.id, r.emoji)
                      }
                      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 text-xs rounded-full border transition-colors ${
                        r.userReacted
                          ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <span>{r.emoji}</span>
                      <span className="font-medium">{r.count}</span>
                    </button>
                  ))}
                </div>
              )}

              <div
                className={`absolute top-1/2 -translate-y-1/2 ${isOwn ? "right-full mr-1" : "left-full ml-1"} opacity-0 group-hover/bubble:opacity-100 transition-opacity flex items-center gap-0.5`}
              >
                <button
                  onClick={() => this.toggleReactionPicker(comment.id)}
                  className="p-1 text-slate-400 hover:text-amber-500 transition-colors"
                  title="React"
                >
                  <HiFaceSmile className="w-3.5 h-3.5" />
                </button>
                {isOwn && comment.type === "TEXT" && (
                  <>
                    <button
                      onClick={() => this.startEdit(comment)}
                      className="p-1 text-slate-400 hover:text-indigo-600 transition-colors"
                      title="Edit"
                    >
                      <HiPencilSquare className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => this.handleDelete(comment.id)}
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
                  className={`absolute bottom-full mb-1 ${isOwn ? "right-0" : "left-0"} z-10`}
                >
                  <EmojiReactionPicker
                    onSelect={(emoji) =>
                      this.handleToggleReaction(comment.id, emoji)
                    }
                    onClose={() =>
                      this.setState({ activeReactionCommentId: null })
                    }
                    reactions={commentReactions.map((r) => ({
                      ...r,
                      hasReacted: r.userReacted,
                    }))}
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
  };

  renderDateSeparator = (date) => (
    <div className="flex items-center justify-center my-6">
      <span className="text-[10px] font-medium text-slate-300">
        {format(date, "MMMM d, yyyy")}
      </span>
    </div>
  );

  renderCommentList = () => {
    const { comments } = this.state;

    return comments.map((comment, index) => {
      if (comment.isDeleted) return null;

      const prev = comments[index - 1];
      const currentDate = comment.createdAt
        ? new Date(comment.createdAt)
        : null;
      const prevDate = prev?.createdAt ? new Date(prev.createdAt) : null;
      const showDateSeparator =
        index === 0 ||
        (isValidDate(prevDate) &&
          isValidDate(currentDate) &&
          prevDate.getDate() !== currentDate.getDate());
      const isAction = comment.type === "ACTION" || comment.type === "SYSTEM";

      return (
        <React.Fragment key={comment.id}>
          {showDateSeparator &&
            isValidDate(currentDate) &&
            this.renderDateSeparator(currentDate)}
          {isAction
            ? this.renderActionComment(comment)
            : this.renderTextComment(comment)}
        </React.Fragment>
      );
    });
  };

  renderFilePreview = () => {
    const { selectedFile } = this.state;
    if (!selectedFile) return null;

    return (
      <div className="flex items-center gap-2 mb-2 px-2 py-1.5 bg-indigo-50 rounded-lg text-sm text-indigo-700">
        <HiPaperClip className="w-4 h-4 flex-shrink-0" />
        <span className="truncate flex-1">{selectedFile.name}</span>
        <span className="text-xs text-indigo-400 flex-shrink-0">
          {formatFileSize(selectedFile.size)}
        </span>
        <button
          onClick={this.handleRemoveFile}
          className="p-0.5 rounded hover:bg-indigo-100 text-indigo-400 hover:text-indigo-600 flex-shrink-0"
        >
          <HiX className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  render() {
    const { postId, embedded } = this.props;
    const {
      comments,
      loading,
      loadingMore,
      text,
      sending,
      hasMore,
      participants,
      selectedFile,
    } = this.state;
    const safeText = text || "";
    const canSend = (safeText.trim() || selectedFile) && !sending;

    if (!postId) return null;

    const containerClass = embedded
      ? "w-full h-full bg-white flex flex-col"
      : "fixed inset-y-0 right-0 w-full sm:w-[420px] bg-white border-l border-slate-200 shadow-xl z-50 flex flex-col animate-in slide-in-from-right duration-300";

    return (
      <div className={containerClass}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-50 shrink-0">
          <h3 className="text-sm font-semibold text-slate-800">Discussion</h3>
          <span className="text-xs text-slate-400 font-medium bg-slate-50 px-2 py-0.5 rounded-full">
            {comments.length}
            {hasMore ? "+" : ""}
          </span>
        </div>

        <div
          ref={this.scrollContainerRef}
          className="flex-1 overflow-y-auto px-4 py-4 space-y-1 bg-white scroll-smooth custom-scrollbar"
        >
          <div ref={this.messagesTopRef} className="h-px" />

          {loadingMore && (
            <div className="flex items-center justify-center py-3">
              <LoadingSpinner size="xs" />
              <span className="ml-2 text-xs text-slate-400">
                Loading older messages...
              </span>
            </div>
          )}

          {!loadingMore && hasMore && (
            <div className="flex items-center justify-center py-2">
              <button
                onClick={this.loadMoreComments}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors"
              >
                <HiChevronUp className="w-3.5 h-3.5" />
                Load older messages
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-10">
              <LoadingSpinner size="sm" />
            </div>
          ) : comments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center h-full opacity-60">
              <p className="text-sm text-slate-400">No messages yet</p>
            </div>
          ) : (
            this.renderCommentList()
          )}

          <div ref={this.messagesEndRef} />
        </div>

        <div className="px-4 py-3 bg-white shrink-0 border-t border-slate-100 relative z-30">
          {this.renderFilePreview()}
          <div className="flex items-center gap-1 bg-slate-50 rounded-xl p-1.5 border border-transparent focus-within:border-indigo-200 focus-within:bg-white transition-all">
            <input
              ref={this.fileInputRef}
              type="file"
              className="hidden"
              accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,application/pdf"
              onChange={this.handleFileSelect}
            />
            <button
              onClick={() => this.fileInputRef.current?.click()}
              className="p-2 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 transition-colors flex-shrink-0"
              title="Attach file (max 10MB)"
            >
              <HiPaperClip className="w-4 h-4" />
            </button>

            <MentionInput
              ref={this.inputRef}
              value={safeText}
              onChange={this.handleMentionInputChange}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.defaultPrevented) {
                  e.preventDefault();
                  this.handleSend();
                }
              }}
              users={participants}
              placeholder="Write a comment... (@ to mention)"
              className="flex-1 px-3 py-2 text-sm bg-transparent border-none focus:ring-0 focus:outline-none resize-none placeholder:text-slate-400 text-slate-700 min-h-[36px] max-h-[120px]"
              rows={1}
            />

            <QuickReplyMenu onSelect={this.handleUseTemplate} />

            <button
              onClick={this.handleSend}
              disabled={!canSend}
              className={`p-2 rounded-lg transition-all duration-200 flex-shrink-0 ${
                canSend
                  ? "text-indigo-600 hover:bg-indigo-50"
                  : "text-slate-300 cursor-not-allowed"
              }`}
            >
              <HiPaperAirplane className="w-5 h-5" />
            </button>
          </div>
          <p className="text-[10px] text-slate-400 mt-1.5 px-2">
            Enter to send · Shift+Enter new line · @ mention · 📎 attach
          </p>
        </div>
      </div>
    );
  }
}

export default ApprovalChatPanel;
