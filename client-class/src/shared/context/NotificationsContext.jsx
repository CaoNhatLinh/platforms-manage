import React, { Component, createContext } from "react";
import PropTypes from "prop-types";
import socketService from "@/shared/services/socketService";
import { logError } from "@/shared/utils/logger";

export const NotificationsContext = createContext();

/**
 * NotificationsProvider - Manages application notifications
 *
 * Centralizes:
 * - Toast notifications
 * - Real-time system alerts
 * - Notification history
 * - Queue notifications
 * - Error notifications
 *
 * @example
 * <NotificationsProvider>
 *   <App />
 * </NotificationsProvider>
 *
 * // In child component:
 * static contextType = NotificationsContext;
 * this.context.showSuccess('Post created successfully');
 */
export class NotificationsProvider extends Component {
  constructor(props) {
    super(props);

    this.state = {
      // Notifications list
      notifications: [],

      // Notification counts
      unreadCount: 0,

      // Active toast
      activeToast: null,

      // Settings
      maxNotifications: 50,
      autoHideDelay: 5000,
      enableSound: true,
    };

    this._isMounted = false;
    this.socketUnsubscribes = [];
    this.toastTimeout = null;
  }

  componentDidMount() {
    this._isMounted = true;
    this.setupSocketListeners();
  }

  componentWillUnmount() {
    this._isMounted = false;
    this.cleanupSocketListeners();
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
    }
  }

  /**
   * Safe setState wrapper
   */
  safeSetState = (state, callback) => {
    if (this._isMounted) {
      this.setState(state, callback);
    }
  };

  /**
   * Setup socket listeners for real-time notifications
   */
  setupSocketListeners = () => {
    // System notifications
    const unsubSystem = socketService.on("notification:system", (data) => {
      this.addNotification({
        type: "system",
        title: data.title,
        message: data.message,
        priority: data.priority || "normal",
      });
    });

    // Queue notifications
    const unsubQueue = socketService.on("notification:queue", (data) => {
      this.addNotification({
        type: "queue",
        title: "Queue Update",
        message: data.message,
        priority: "normal",
      });
    });

    // Error notifications
    const unsubError = socketService.on("notification:error", (data) => {
      this.addNotification({
        type: "error",
        title: "Error",
        message: data.message,
        priority: "high",
      });
    });

    // Deadline reminder notifications (24h, 8h, 2h before expiry)
    const unsubDeadlineReminder = socketService.on(
      "notification:deadline_reminder",
      (data) => {
        this.addNotification({
          type: "deadline",
          title: "Deadline Reminder",
          message: data.message,
          priority: data.urgencyLevel === "critical" ? "high" : "normal",
          postId: data.postId,
          metadata: {
            deadline: data.deadline,
            hoursRemaining: data.hoursRemaining,
            urgencyLevel: data.urgencyLevel,
          },
        });
      },
    );

    // Deadline expired notifications (overdue + escalated)
    const unsubDeadlineExpired = socketService.on(
      "notification:deadline_expired",
      (data) => {
        this.addNotification({
          type: "deadline",
          title: "Deadline Expired",
          message: data.message,
          priority: "high",
          postId: data.postId,
          metadata: {
            deadline: data.deadline,
            hoursOverdue: data.hoursOverdue,
            escalatedAt: data.escalatedAt,
          },
        });
      },
    );

    this.socketUnsubscribes = [
      unsubSystem,
      unsubQueue,
      unsubError,
      unsubDeadlineReminder,
      unsubDeadlineExpired,
    ];
  };

  /**
   * Cleanup socket listeners
   */
  cleanupSocketListeners = () => {
    this.socketUnsubscribes.forEach((unsubscribe) => {
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    });
    this.socketUnsubscribes = [];
  };

  /**
   * Generate unique notification ID
   */
  generateId = () => {
    return `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  /**
   * Add notification to list
   */
  addNotification = (notification) => {
    const { notifications, maxNotifications } = this.state;

    const newNotification = {
      id: this.generateId(),
      timestamp: new Date().toISOString(),
      read: false,
      ...notification,
    };

    // Limit notifications list
    const updatedNotifications = [newNotification, ...notifications].slice(
      0,
      maxNotifications,
    );

    this.safeSetState({
      notifications: updatedNotifications,
      unreadCount: this.state.unreadCount + 1,
    });

    // Show toast for high priority or error notifications
    if (notification.priority === "high" || notification.type === "error") {
      this.showToast(newNotification);
    }

    return newNotification.id;
  };

  /**
   * Show success toast
   */
  showSuccess = (message, title = "Success") => {
    const id = this.addNotification({
      type: "success",
      title,
      message,
      priority: "normal",
    });

    const notification = this.state.notifications.find((n) => n.id === id);
    if (notification) {
      this.showToast(notification);
    }
  };

  /**
   * Show error toast
   */
  showError = (message, title = "Error") => {
    const id = this.addNotification({
      type: "error",
      title,
      message,
      priority: "high",
    });

    const notification = this.state.notifications.find((n) => n.id === id);
    if (notification) {
      this.showToast(notification);
    }
  };

  /**
   * Show warning toast
   */
  showWarning = (message, title = "Warning") => {
    const id = this.addNotification({
      type: "warning",
      title,
      message,
      priority: "normal",
    });

    const notification = this.state.notifications.find((n) => n.id === id);
    if (notification) {
      this.showToast(notification);
    }
  };

  /**
   * Show info toast
   */
  showInfo = (message, title = "Info") => {
    const id = this.addNotification({
      type: "info",
      title,
      message,
      priority: "low",
    });

    const notification = this.state.notifications.find((n) => n.id === id);
    if (notification) {
      this.showToast(notification);
    }
  };

  /**
   * Show toast notification
   */
  showToast = (notification) => {
    // Clear existing toast timeout
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
    }

    this.safeSetState({ activeToast: notification });

    // Auto-hide toast
    this.toastTimeout = setTimeout(() => {
      this.hideToast();
    }, this.state.autoHideDelay);
  };

  /**
   * Hide active toast
   */
  hideToast = () => {
    this.safeSetState({ activeToast: null });
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
  };

  /**
   * Mark notification as read
   */
  markAsRead = (notificationId) => {
    const { notifications } = this.state;

    const updatedNotifications = notifications.map((n) => {
      if (n.id === notificationId && !n.read) {
        return { ...n, read: true };
      }
      return n;
    });

    const unreadCount = updatedNotifications.filter((n) => !n.read).length;

    this.safeSetState({
      notifications: updatedNotifications,
      unreadCount,
    });
  };

  /**
   * Mark all as read
   */
  markAllAsRead = () => {
    const { notifications } = this.state;

    const updatedNotifications = notifications.map((n) => ({
      ...n,
      read: true,
    }));

    this.safeSetState({
      notifications: updatedNotifications,
      unreadCount: 0,
    });
  };

  /**
   * Remove notification
   */
  removeNotification = (notificationId) => {
    const { notifications } = this.state;

    const notification = notifications.find((n) => n.id === notificationId);
    const updatedNotifications = notifications.filter(
      (n) => n.id !== notificationId,
    );
    const unreadCount = !notification?.read
      ? this.state.unreadCount - 1
      : this.state.unreadCount;

    this.safeSetState({
      notifications: updatedNotifications,
      unreadCount: Math.max(0, unreadCount),
    });
  };

  /**
   * Clear all notifications
   */
  clearAll = () => {
    this.safeSetState({
      notifications: [],
      unreadCount: 0,
    });
  };

  /**
   * Clear notifications by type
   */
  clearByType = (type) => {
    const { notifications } = this.state;

    const removedUnreadCount = notifications.filter(
      (n) => n.type === type && !n.read,
    ).length;
    const updatedNotifications = notifications.filter((n) => n.type !== type);

    this.safeSetState({
      notifications: updatedNotifications,
      unreadCount: Math.max(0, this.state.unreadCount - removedUnreadCount),
    });
  };

  /**
   * Get notifications by type
   */
  getByType = (type) => {
    return this.state.notifications.filter((n) => n.type === type);
  };

  /**
   * Get unread notifications
   */
  getUnread = () => {
    return this.state.notifications.filter((n) => !n.read);
  };

  /**
   * Update notification settings
   */
  updateSettings = (settings) => {
    this.safeSetState(settings);
  };

  render() {
    // ✅ EXPLICIT structure - prevents unnecessary re-renders
    const value = {
      // Notifications Data
      data: {
        notifications: this.state.notifications,
        unreadCount: this.state.unreadCount,
        activeToast: this.state.activeToast,
      },

      // Settings
      settings: {
        maxNotifications: this.state.maxNotifications,
        autoHideDelay: this.state.autoHideDelay,
        enableSound: this.state.enableSound,
      },

      // Toast Actions
      toast: {
        showSuccess: this.showSuccess,
        showError: this.showError,
        showWarning: this.showWarning,
        showInfo: this.showInfo,
        show: this.showToast,
        hide: this.hideToast,
      },

      // Notification Actions
      actions: {
        add: this.addNotification,
        markAsRead: this.markAsRead,
        markAllAsRead: this.markAllAsRead,
        remove: this.removeNotification,
        clearAll: this.clearAll,
        clearByType: this.clearByType,
        getByType: this.getByType,
        getUnread: this.getUnread,
        updateSettings: this.updateSettings,
      },
    };

    return (
      <NotificationsContext.Provider value={value}>
        {this.props.children}
      </NotificationsContext.Provider>
    );
  }
}

NotificationsProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

/**
 * HOC to inject Notifications context
 * @param {React.ComponentType} Component - Component to wrap
 * @returns {React.ComponentType} Wrapped component with notifications prop
 */
export function withNotifications(Component) {
  class WithNotifications extends React.Component {
    render() {
      return (
        <NotificationsContext.Consumer>
          {(context) => {
            if (!context) {
              logError(
                "withNotifications must be used within NotificationsProvider",
              );
              return null;
            }
            return <Component {...this.props} notifications={context} />;
          }}
        </NotificationsContext.Consumer>
      );
    }
  }

  WithNotifications.displayName = `WithNotifications(${Component.displayName || Component.name || "Component"})`;

  return WithNotifications;
}
