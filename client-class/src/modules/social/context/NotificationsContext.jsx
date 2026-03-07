import React, { Component, createContext } from "react";

import PropTypes from "prop-types";

import socketService from "../services/socketService";
import { logError } from "../utils/logger";

const DEFAULT_MAX_NOTIFICATIONS = 50;
const DEFAULT_AUTO_HIDE_DELAY_MS = 5000;

const NotificationsContext = createContext();

class NotificationsProvider extends Component {
  constructor(props) {
    super(props);
    this.state = {
      notifications: [],
      unreadCount: 0,
      activeToast: null,
      maxNotifications: DEFAULT_MAX_NOTIFICATIONS,
      autoHideDelay: DEFAULT_AUTO_HIDE_DELAY_MS,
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

  safeSetState = (state, callback) => {
    if (this._isMounted) {
      this.setState(state, callback);
    }
  };

  setupSocketListeners = () => {
    const unsubSystem = socketService.on("notification:system", (data) => {
      this.addNotification({
        type: "system",
        title: data.title,
        message: data.message,
        priority: data.priority || "normal",
      });
    });

    const unsubQueue = socketService.on("notification:queue", (data) => {
      this.addNotification({
        type: "queue",
        title: "Queue Update",
        message: data.message,
        priority: "normal",
      });
    });

    const unsubError = socketService.on("notification:error", (data) => {
      this.addNotification({
        type: "error",
        title: "Error",
        message: data.message,
        priority: "high",
      });
    });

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

  cleanupSocketListeners = () => {
    this.socketUnsubscribes.forEach((unsubscribe) => {
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    });
    this.socketUnsubscribes = [];
  };

  generateId = () =>
    `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  addNotification = (notification) => {
    const { notifications, maxNotifications } = this.state;

    const newNotification = {
      id: this.generateId(),
      timestamp: new Date().toISOString(),
      read: false,
      ...notification,
    };

    const updatedNotifications = [newNotification, ...notifications].slice(
      0,
      maxNotifications,
    );

    this.safeSetState({
      notifications: updatedNotifications,
      unreadCount: this.state.unreadCount + 1,
    });

    if (notification.priority === "high" || notification.type === "error") {
      this.showToast(newNotification);
    }

    return newNotification.id;
  };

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

  showToast = (notification) => {
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
    }

    this.safeSetState({ activeToast: notification });

    this.toastTimeout = setTimeout(() => {
      this.hideToast();
    }, this.state.autoHideDelay);
  };

  hideToast = () => {
    this.safeSetState({ activeToast: null });
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
  };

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

  clearAll = () => {
    this.safeSetState({
      notifications: [],
      unreadCount: 0,
    });
  };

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

  getByType = (type) => this.state.notifications.filter((n) => n.type === type);

  getUnread = () => this.state.notifications.filter((n) => !n.read);

  updateSettings = (settings) => {
    this.safeSetState(settings);
  };

  render() {
    const value = {
      data: {
        notifications: this.state.notifications,
        unreadCount: this.state.unreadCount,
        activeToast: this.state.activeToast,
      },
      settings: {
        maxNotifications: this.state.maxNotifications,
        autoHideDelay: this.state.autoHideDelay,
        enableSound: this.state.enableSound,
      },
      toast: {
        showSuccess: this.showSuccess,
        showError: this.showError,
        showWarning: this.showWarning,
        showInfo: this.showInfo,
        show: this.showToast,
        hide: this.hideToast,
      },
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

const withNotifications = (WrappedComponent) => {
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
            return <WrappedComponent {...this.props} notifications={context} />;
          }}
        </NotificationsContext.Consumer>
      );
    }
  }

  WithNotifications.displayName = `WithNotifications(${WrappedComponent.displayName || WrappedComponent.name || "Component"})`;

  return WithNotifications;
};

export { NotificationsContext, NotificationsProvider, withNotifications };
