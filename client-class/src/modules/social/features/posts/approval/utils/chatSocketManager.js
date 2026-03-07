/**
 * chatSocketManager.js
 * Manages WebSocket subscriptions for the approval chat.
 * Extracted from ApprovalChatPanel to follow SRP.
 */

import { toast } from 'react-hot-toast';
import { socketService } from '../../../../services/socketService';

var MENTION_TOAST_DURATION = 4000;

/**
 * Set up approval socket listeners.
 * @param {string} postId
 * @param {string} currentUserId
 * @param {Object} callbacks - { onNewComment, onCommentUpdated, onCommentDeleted }
 * @returns {Function} cleanup function to unsubscribe all listeners
 */
export function setupApprovalSocket(postId, currentUserId, callbacks) {
  var unsubs = [];

  unsubs.push(
    socketService.onApprovalNewComment(function (data) {
      if (data.postId !== postId) return;
      callbacks.onNewComment(data.comment);
    }),
  );

  unsubs.push(
    socketService.onApprovalCommentUpdated(function (data) {
      if (data.postId !== postId) return;
      callbacks.onCommentUpdated(data.commentId, data.text);
    }),
  );

  unsubs.push(
    socketService.onApprovalCommentDeleted(function (data) {
      if (data.postId !== postId) return;
      callbacks.onCommentDeleted(data.commentId);
    }),
  );

  var unsub4 = socketService.onMention
    ? socketService.onMention(function (data) {
      if (
        data.postId === postId &&
        data.mentionedUserId === currentUserId
      ) {
        toast(
          (data.mentionerName || 'Someone') + ' mentioned you',
          { icon: '🔔', duration: MENTION_TOAST_DURATION },
        );
      }
    })
    : null;

  if (unsub4) unsubs.push(unsub4);

  return function cleanup() {
    unsubs.forEach(function (unsub) {
      if (typeof unsub === 'function') unsub();
    });
  };
}
