import React, { Component, createRef } from "react";

import { toast } from "react-hot-toast";
import {
  HiChevronUp,
  HiPaperAirplane,
  HiPaperClip,
  HiXMark,
} from "react-icons/hi2";
import { formatFileSize } from "../../../../utils/formatters";

import ChatMessageList from "./ChatMessageList";
import LoadingSpinner from "../../../shared/ui/LoadingSpinner";
import MentionInput from "./MentionInput";
import QuickReplyMenu from "./QuickReplyMenu";
import { approvalService } from "../../../../services/approvalService";
import { setupApprovalSocket } from "../utils/chatSocketManager";
import { logError } from "../../../../utils/logger";

const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;
const PAGE_SIZE = 30;
const SCROLL_DELAY_MS = 100;
const SCROLL_OBSERVER_THRESHOLD = 0.1;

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
    this._cleanupSocket = setupApprovalSocket(
      this.props.postId,
      this.props.currentUserId,
      {
        onNewComment: (comment) => {
          this.setState((prev) => {
            const exists = prev.comments.some(
              (c) =>
                c.id === comment?.id ||
                (c._optimistic &&
                  c.text === comment?.text &&
                  c.userId === comment?.userId),
            );
            if (exists) return null;
            return {
              comments: [
                ...prev.comments,
                {
                  id: comment.id,
                  userId: comment.userId,
                  userName: comment.userName,
                  userAvatar: comment.userAvatar,
                  text: comment.text,
                  type: comment.type,
                  mentions: comment.mentions || [],
                  createdAt: comment.createdAt,
                },
              ],
            };
          }, this.scrollToBottom);
        },
        onCommentUpdated: (commentId, text) => {
          this.setState((prev) => ({
            comments: prev.comments.map((c) =>
              c.id === commentId
                ? { ...c, text: text, isEdited: true }
                : c,
            ),
          }));
        },
        onCommentDeleted: (commentId) => {
          this.setState((prev) => ({
            comments: prev.comments.filter((c) => c.id !== commentId),
          }));
        },
      },
    );
  };

  cleanupSocket = () => {
    if (typeof this._cleanupSocket === "function") {
      this._cleanupSocket();
      this._cleanupSocket = null;
    }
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

  handleToggleReactionPicker = (commentId) => {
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

  handleAttachClick = () => {
    this.fileInputRef.current?.click();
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

    const mentionIds = (mentions || []).filter((id) => id && typeof id === 'string');
    const optimistic = buildOptimisticComment(
      currentUserId,
      trimmedText,
      mentionIds,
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
    if (e.key === "Enter" && !e.shiftKey && !e.defaultPrevented) {
      e.preventDefault();
      this.handleSend();
    }
  };

  handleStartEdit = (commentId, text) => {
    this.setState({ editingId: commentId, editText: text });
  };

  handleCancelEdit = () => {
    this.setState({ editingId: null, editText: "" });
  };

  handleSaveEdit = async () => {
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
      logError("ApprovalChatPanel.handleSaveEdit", err);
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

  handleEditTextChange = (e) => {
    this.setState({ editText: e.target.value });
  };

  handleCloseReactionPicker = () => {
    this.setState({ activeReactionCommentId: null });
  };

  handleEmojiSelect = (emoji) => {
    const { activeReactionCommentId } = this.state;
    if (!activeReactionCommentId) return;
    this.handleToggleReaction(activeReactionCommentId, emoji);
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
            <ChatMessageList
              comments={comments}
              currentUserId={this.props.currentUserId}
              editingId={this.state.editingId}
              editText={this.state.editText}
              reactions={this.state.reactions}
              activeReactionCommentId={this.state.activeReactionCommentId}
              selectedFile={selectedFile}
              onToggleReactionPicker={this.handleToggleReactionPicker}
              onReaction={this.handleToggleReaction}
              onStartEdit={this.handleStartEdit}
              onCancelEdit={this.handleCancelEdit}
              onSaveEdit={this.handleSaveEdit}
              onDelete={this.handleDelete}
              onEditTextChange={this.handleEditTextChange}
              onEmojiSelect={this.handleEmojiSelect}
              onCloseReactionPicker={this.handleCloseReactionPicker}
              onRemoveFile={this.handleRemoveFile}
            />
          )}

          <div ref={this.messagesEndRef} />
        </div>

        <div className="px-4 py-3 bg-white shrink-0 border-t border-slate-100 relative z-30">
          {selectedFile && (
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
                <HiXMark className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <div className="flex items-center gap-1 bg-slate-50 rounded-xl p-1.5 border border-transparent focus-within:border-indigo-200 focus-within:bg-white transition-all">
            <input
              ref={this.fileInputRef}
              type="file"
              className="hidden"
              accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,application/pdf"
              onChange={this.handleFileSelect}
            />
            <button
              onClick={this.handleAttachClick}
              className="p-2 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 transition-colors flex-shrink-0"
              title="Attach file (max 10MB)"
            >
              <HiPaperClip className="w-4 h-4" />
            </button>

            <MentionInput
              ref={this.inputRef}
              value={safeText}
              onChange={this.handleMentionInputChange}
              onKeyDown={this.handleKeyDown}
              users={participants}
              placeholder="Write a comment... (@ to mention)"
              className="flex-1 px-3 py-2 text-sm bg-transparent border-none focus:ring-0 focus:outline-none resize-none placeholder:text-slate-400 text-slate-700 min-h-[36px] max-h-[120px]"
              rows={1}
            />

            <QuickReplyMenu onSelect={this.handleUseTemplate} />

            <button
              onClick={this.handleSend}
              disabled={!canSend}
              className={`p-2 rounded-lg transition-all duration-200 flex-shrink-0 ${canSend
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
