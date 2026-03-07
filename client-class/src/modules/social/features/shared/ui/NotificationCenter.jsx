import React, { Component, createRef } from "react";

import {
  HiArrowPath,
  HiAtSymbol,
  HiBell,
  HiBellAlert,
  HiCheckCircle,
  HiChevronRight,
  HiClock,
  HiCog6Tooth,
  HiTrash,
  HiXCircle,
} from "react-icons/hi2";

import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from "../../../constants/time";

const DAYS_IN_WEEK = 7;
const MAX_BADGE_COUNT = 9;
const MAX_SETTINGS_TYPES = 5;
const MIN_NOTIFICATIONS_FOR_FOOTER = 5;

const NOTIFICATION_TYPES = {
  mention: {
    label: "Mentions",
    icon: HiAtSymbol,
    color: "text-blue-600",
    bg: "bg-blue-50",
  },
  deadline_warning: {
    label: "Deadlines",
    icon: HiClock,
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
  deadline_critical: {
    label: "Urgent",
    icon: HiBellAlert,
    color: "text-rose-600",
    bg: "bg-rose-50",
  },
  approved: {
    label: "Approved",
    icon: HiCheckCircle,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
  },
  rejected: {
    label: "Rejected",
    icon: HiXCircle,
    color: "text-rose-600",
    bg: "bg-rose-50",
  },
  revision_requested: {
    label: "Revision",
    icon: HiArrowPath,
    color: "text-purple-600",
    bg: "bg-purple-50",
  },
  comment: {
    label: "Comments",
    icon: HiBell,
    color: "text-slate-600",
    bg: "bg-slate-50",
  },
};

class NotificationCenter extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isOpen: false,
      activeFilter: "all",
      browserPushEnabled: false,
      showSettings: false,
    };
    this.panelRef = createRef();
  }

  componentDidMount() {
    document.addEventListener("mousedown", this.handleClickOutside);
    this.checkPushPermission();
  }

  componentWillUnmount() {
    document.removeEventListener("mousedown", this.handleClickOutside);
  }

  handleClickOutside = (e) => {
    if (this.panelRef.current && !this.panelRef.current.contains(e.target)) {
      this.setState({ isOpen: false, showSettings: false });
    }
  };

  checkPushPermission = () => {
    if ("Notification" in window) {
      this.setState({
        browserPushEnabled: Notification.permission === "granted",
      });
    }
  };

  requestPushPermission = async () => {
    if ("Notification" in window) {
      const permission = await Notification.requestPermission();
      this.setState({
        browserPushEnabled: permission === "granted",
      });
      if (permission === "granted") {
        this.props.onPushEnabled?.();
      }
    }
  };

  getFilteredNotifications = () => {
    const { notifications = [] } = this.props;
    const { activeFilter } = this.state;

    if (activeFilter === "all") return notifications;
    if (activeFilter === "unread") return notifications.filter((n) => !n.read);
    return notifications.filter((n) => n.type === activeFilter);
  };

  getUnreadCount = () => {
    const { notifications = [] } = this.props;
    return notifications.filter((n) => !n.read).length;
  };

  handleMarkAsRead = (notification) => {
    this.props.onMarkAsRead?.(notification.id);
  };

  handleMarkAllAsRead = () => {
    this.props.onMarkAllAsRead?.();
  };

  handleNotificationClick = (notification) => {
    this.handleMarkAsRead(notification);
    this.props.onNotificationClick?.(notification);
    this.setState({ isOpen: false });
  };

  handleDelete = (notification, e) => {
    e.stopPropagation();
    this.props.onDelete?.(notification.id);
  };

  handleDeleteFromData = (e) => {
    e.stopPropagation();
    const id = e.currentTarget.dataset.notificationId;
    if (id) this.props.onDelete?.(id);
  };

  toggleOpen = () => {
    this.setState((prev) => ({ isOpen: !prev.isOpen }));
  };

  handleShowSettings = () => {
    this.setState({ showSettings: true });
  };

  handleHideSettings = () => {
    this.setState({ showSettings: false });
  };

  handleFilterChange = (e) => {
    const filter = e.currentTarget.dataset.filter;
    if (filter) this.setState({ activeFilter: filter });
  };

  handleNotificationClickFromData = (e) => {
    const id = e.currentTarget.dataset.notificationId;
    const { notifications = [] } = this.props;
    const notification = notifications.find((n) => n.id === id);
    if (notification) this.handleNotificationClick(notification);
  };

  formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / MS_PER_MINUTE);
    const hours = Math.floor(diff / MS_PER_HOUR);
    const days = Math.floor(diff / MS_PER_DAY);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < DAYS_IN_WEEK) return `${days}d ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  renderSettings = () => {
    const { browserPushEnabled } = this.state;

    return (
      <div className="absolute inset-0 bg-white z-10 animate-in slide-in-from-right duration-200">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100">
          <button
            onClick={this.handleHideSettings}
            className="p-1 rounded-md hover:bg-slate-100"
          >
            <HiChevronRight className="w-5 h-5 text-slate-400 rotate-180" />
          </button>
          <span className="text-sm font-semibold text-slate-800">
            Notification Settings
          </span>
        </div>
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                <HiBell className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-800">
                  Browser notifications
                </p>
                <p className="text-xs text-slate-500">
                  Get notified even when not on page
                </p>
              </div>
            </div>
            {browserPushEnabled ? (
              <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs font-medium rounded-full">
                Enabled
              </span>
            ) : (
              <button
                onClick={this.requestPushPermission}
                className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700"
              >
                Enable
              </button>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500 font-medium mb-3">
              Notify me about:
            </p>
            {Object.entries(NOTIFICATION_TYPES)
              .slice(0, MAX_SETTINGS_TYPES)
              .map(([key, config]) => (
                <label
                  key={key}
                  className="flex items-center gap-3 py-2 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    defaultChecked={true}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <config.icon className={`w-4 h-4 ${config.color}`} />
                  <span className="text-sm text-slate-700">{config.label}</span>
                </label>
              ))}
          </div>
        </div>
      </div>
    );
  };

  render() {
    const { notifications = [] } = this.props;
    const { isOpen, activeFilter, showSettings } = this.state;
    const unreadCount = this.getUnreadCount();
    const filteredNotifications = this.getFilteredNotifications();

    return (
      <div className="relative" ref={this.panelRef}>
        <button
          onClick={this.toggleOpen}
          className={`relative p-2 rounded-lg transition-all duration-150 ${
            isOpen
              ? "bg-indigo-100 text-indigo-600"
              : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          }`}
        >
          <HiBell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-in zoom-in duration-200">
              {unreadCount > MAX_BADGE_COUNT ? "9+" : unreadCount}
            </span>
          )}
        </button>

        {isOpen && (
          <div className="absolute top-full right-0 mt-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
            <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-96 max-h-[500px] overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    Notifications
                  </h3>
                  {unreadCount > 0 && (
                    <p className="text-xs text-slate-500">
                      {unreadCount} unread
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={this.handleMarkAllAsRead}
                      className="text-xs text-indigo-600 hover:text-indigo-700 font-medium"
                    >
                      Mark all read
                    </button>
                  )}
                  <button
                    onClick={this.handleShowSettings}
                    className="p-1.5 rounded-md hover:bg-slate-200 text-slate-400 hover:text-slate-600"
                  >
                    <HiCog6Tooth className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex gap-1 px-2 py-2 border-b border-slate-100 overflow-x-auto">
                {[
                  { key: "all", label: "All" },
                  { key: "unread", label: "Unread" },
                  { key: "mention", label: "Mentions" },
                  { key: "deadline_warning", label: "Deadlines" },
                ].map(({ key, label }) => (
                  <button
                    key={key}
                    data-filter={key}
                    onClick={this.handleFilterChange}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                      activeFilter === key
                        ? "bg-indigo-100 text-indigo-700"
                        : "text-slate-500 hover:bg-slate-100"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {showSettings && this.renderSettings()}

              {!showSettings && (
                <div className="flex-1 overflow-y-auto">
                  {filteredNotifications.length === 0 ? (
                    <div className="py-12 text-center">
                      <HiBell className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm text-slate-500">No notifications</p>
                    </div>
                  ) : (
                    filteredNotifications.map((notification) => {
                      const config =
                        NOTIFICATION_TYPES[notification.type] ||
                        NOTIFICATION_TYPES.comment;
                      const Icon = config.icon;

                      return (
                        <button
                          key={notification.id}
                          data-notification-id={notification.id}
                          onClick={this.handleNotificationClickFromData}
                          className={`w-full px-4 py-3 flex items-start gap-3 text-left transition-colors hover:bg-slate-50 ${
                            !notification.read ? "bg-indigo-50/50" : ""
                          }`}
                        >
                          <div
                            className={`w-9 h-9 rounded-lg ${config.bg} flex items-center justify-center flex-shrink-0`}
                          >
                            <Icon className={`w-4.5 h-4.5 ${config.color}`} />
                          </div>

                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-slate-800 line-clamp-2">
                              {notification.title || notification.message}
                            </p>
                            {notification.postTitle && (
                              <p className="text-xs text-slate-500 mt-0.5 truncate">
                                {notification.postTitle}
                              </p>
                            )}
                            <p className="text-xs text-slate-400 mt-1">
                              {this.formatTime(notification.createdAt)}
                            </p>
                          </div>

                          {!notification.read && (
                            <div className="w-2 h-2 rounded-full bg-indigo-500 flex-shrink-0 mt-2" />
                          )}

                          <button
                            data-notification-id={notification.id}
                            onClick={this.handleDeleteFromData}
                            className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-600 opacity-0 group-hover:opacity-100 flex-shrink-0"
                          >
                            <HiTrash className="w-4 h-4" />
                          </button>
                        </button>
                      );
                    })
                  )}
                </div>
              )}

              {notifications.length > MIN_NOTIFICATIONS_FOR_FOOTER && !showSettings && (
                <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/50">
                  <button className="w-full text-xs text-indigo-600 hover:text-indigo-700 font-medium text-center">
                    View all notifications
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }
}

export default NotificationCenter;
