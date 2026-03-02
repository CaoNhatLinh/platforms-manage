import React, { Component, createContext } from "react";
import PropTypes from "prop-types";
import { postsService } from "@/shared/services/postsService";
import socketService from "@/shared/services/socketService";
import { handleError } from "@/shared/utils/errorHandler";
import { logError } from "@/shared/utils/logger";

export const PostsQueueContext = createContext();

/**
 * PostsQueueProvider - Manages posts queue state and real-time updates
 *
 * Centralizes:
 * - Queue status monitoring
 * - Real-time socket updates
 * - Task creation and management
 * - Queue statistics
 * - Error handling
 *
 * @example
 * <PostsQueueProvider>
 *   <PostsQueueComponent />
 * </PostsQueueProvider>
 *
 * // In child component:
 * static contextType = PostsQueueContext;
 * const { queueStatus, createBulkTask } = this.context;
 */
export class PostsQueueProvider extends Component {
  constructor(props) {
    super(props);

    this.state = {
      // Queue data
      queueStatus: null,
      tasks: [],
      activeTasks: [],
      completedTasks: [],
      failedTasks: [],

      // Statistics
      totalPosts: 0,
      processedPosts: 0,
      failedPosts: 0,
      queueProgress: 0,

      // Current task
      currentTask: null,

      // UI State
      isLoading: false,
      isCreatingTask: false,
      error: null,

      // Real-time status
      isConnected: false,
      lastUpdate: null,
    };

    this._isMounted = false;
    this.socketUnsubscribes = [];
  }

  componentDidMount() {
    this._isMounted = true;
    this.loadQueueStatus();
    this.setupSocketListeners();
  }

  componentWillUnmount() {
    this._isMounted = false;
    this.cleanupSocketListeners();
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
   * Setup socket event listeners for real-time updates
   */
  setupSocketListeners = () => {
    // Connect to socket
    socketService.connect();

    // Queue status updates
    const unsubStatus = socketService.on("queue:status", (data) => {
      this.safeSetState({
        queueStatus: data,
        isConnected: true,
        lastUpdate: new Date().toISOString(),
      });
    });

    // Task progress updates
    const unsubProgress = socketService.on("queue:progress", (data) => {
      this.safeSetState({
        queueProgress: data.progress,
        processedPosts: data.processed,
        totalPosts: data.total,
        currentTask:
          data.taskId === this.state.currentTask?.id
            ? data
            : this.state.currentTask,
      });
    });

    // Task completion
    const unsubComplete = socketService.on("queue:task:complete", (data) => {
      this.handleTaskComplete(data);
    });

    // Task failure
    const unsubFailed = socketService.on("queue:task:failed", (data) => {
      this.handleTaskFailed(data);
    });

    // Connection status
    const unsubConnect = socketService.on("connect", () => {
      this.safeSetState({ isConnected: true });
      this.loadQueueStatus(); // Reload on reconnect
    });

    const unsubDisconnect = socketService.on("disconnect", () => {
      this.safeSetState({ isConnected: false });
    });

    // Store unsubscribe functions
    this.socketUnsubscribes = [
      unsubStatus,
      unsubProgress,
      unsubComplete,
      unsubFailed,
      unsubConnect,
      unsubDisconnect,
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
   * Handle task completion
   */
  handleTaskComplete = (taskData) => {
    const { tasks, activeTasks, completedTasks } = this.state;

    this.safeSetState({
      tasks: tasks.map((t) =>
        t.id === taskData.id ? { ...t, status: "completed", ...taskData } : t,
      ),
      activeTasks: activeTasks.filter((t) => t.id !== taskData.id),
      completedTasks: [...completedTasks, taskData],
      currentTask:
        this.state.currentTask?.id === taskData.id
          ? null
          : this.state.currentTask,
    });
  };

  /**
   * Handle task failure
   */
  handleTaskFailed = (taskData) => {
    const { tasks, activeTasks, failedTasks } = this.state;

    this.safeSetState({
      tasks: tasks.map((t) =>
        t.id === taskData.id ? { ...t, status: "failed", ...taskData } : t,
      ),
      activeTasks: activeTasks.filter((t) => t.id !== taskData.id),
      failedTasks: [...failedTasks, taskData],
      failedPosts: this.state.failedPosts + (taskData.failedCount || 0),
    });
  };

  /**
   * Load current queue status
   */
  loadQueueStatus = async () => {
    this.safeSetState({ isLoading: true, error: null });

    try {
      const response = await postsService.getQueueStatus();
      const { status, tasks, stats } = response.data;

      this.safeSetState({
        queueStatus: status,
        tasks: tasks || [],
        activeTasks: tasks?.filter((t) => t.status === "active") || [],
        completedTasks: tasks?.filter((t) => t.status === "completed") || [],
        failedTasks: tasks?.filter((t) => t.status === "failed") || [],
        totalPosts: stats?.total || 0,
        processedPosts: stats?.processed || 0,
        failedPosts: stats?.failed || 0,
        queueProgress: stats?.progress || 0,
        isLoading: false,
      });
    } catch (error) {
      const errorInfo = handleError(error, { action: "loadQueueStatus" });
      this.safeSetState({
        error: errorInfo.message,
        isLoading: false,
      });
    }
  };

  /**
   * Create bulk post task
   */
  createBulkTask = async (posts, options = {}) => {
    this.safeSetState({ isCreatingTask: true, error: null });

    try {
      const response = await postsService.createBulkTask({
        posts,
        ...options,
      });

      const newTask = response.data.task;

      this.safeSetState({
        tasks: [newTask, ...this.state.tasks],
        activeTasks: [newTask, ...this.state.activeTasks],
        currentTask: newTask,
        isCreatingTask: false,
      });

      return { success: true, task: newTask };
    } catch (error) {
      const errorInfo = handleError(error, { action: "createBulkTask" });
      this.safeSetState({
        error: errorInfo.message,
        isCreatingTask: false,
      });
      return { success: false, error: errorInfo.message };
    }
  };

  /**
   * Cancel a task
   */
  cancelTask = async (taskId) => {
    try {
      await postsService.cancelTask(taskId);

      this.safeSetState({
        tasks: this.state.tasks.filter((t) => t.id !== taskId),
        activeTasks: this.state.activeTasks.filter((t) => t.id !== taskId),
        currentTask:
          this.state.currentTask?.id === taskId ? null : this.state.currentTask,
      });

      return { success: true };
    } catch (error) {
      const errorInfo = handleError(error, { action: "cancelTask" });
      return { success: false, error: errorInfo.message };
    }
  };

  /**
   * Retry failed task
   */
  retryTask = async (taskId) => {
    this.safeSetState({ isLoading: true, error: null });

    try {
      const response = await postsService.retryTask(taskId);
      const retriedTask = response.data.task;

      this.safeSetState({
        tasks: this.state.tasks.map((t) => (t.id === taskId ? retriedTask : t)),
        failedTasks: this.state.failedTasks.filter((t) => t.id !== taskId),
        activeTasks: [...this.state.activeTasks, retriedTask],
        isLoading: false,
      });

      return { success: true, task: retriedTask };
    } catch (error) {
      const errorInfo = handleError(error, { action: "retryTask" });
      this.safeSetState({
        error: errorInfo.message,
        isLoading: false,
      });
      return { success: false, error: errorInfo.message };
    }
  };

  /**
   * Get task details
   */
  getTaskDetails = async (taskId) => {
    try {
      const response = await postsService.getTaskDetails(taskId);
      return { success: true, task: response.data.task };
    } catch (error) {
      const errorInfo = handleError(error, { action: "getTaskDetails" });
      return { success: false, error: errorInfo.message };
    }
  };

  /**
   * Clear completed tasks
   */
  clearCompletedTasks = () => {
    this.safeSetState({
      completedTasks: [],
      tasks: this.state.tasks.filter((t) => t.status !== "completed"),
    });
  };

  /**
   * Clear error
   */
  clearError = () => {
    this.safeSetState({ error: null });
  };

  render() {
    // ✅ EXPLICIT structure - prevents unnecessary re-renders
    const value = {
      // Queue Data
      data: {
        queueStatus: this.state.queueStatus,
        tasks: this.state.tasks,
        activeTasks: this.state.activeTasks,
        completedTasks: this.state.completedTasks,
        failedTasks: this.state.failedTasks,
        currentTask: this.state.currentTask,
      },

      // Statistics
      stats: {
        totalPosts: this.state.totalPosts,
        processedPosts: this.state.processedPosts,
        failedPosts: this.state.failedPosts,
        queueProgress: this.state.queueProgress,
      },

      // UI State
      ui: {
        isLoading: this.state.isLoading,
        isCreatingTask: this.state.isCreatingTask,
        error: this.state.error,
        isConnected: this.state.isConnected,
        lastUpdate: this.state.lastUpdate,
      },

      // Actions
      actions: {
        loadQueueStatus: this.loadQueueStatus,
        createBulkTask: this.createBulkTask,
        cancelTask: this.cancelTask,
        retryTask: this.retryTask,
        getTaskDetails: this.getTaskDetails,
        clearCompletedTasks: this.clearCompletedTasks,
        clearError: this.clearError,
      },
    };

    return (
      <PostsQueueContext.Provider value={value}>
        {this.props.children}
      </PostsQueueContext.Provider>
    );
  }
}

PostsQueueProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

/**
 * HOC to inject PostsQueue context
 * @param {React.ComponentType} Component - Component to wrap
 * @returns {React.ComponentType} Wrapped component with postsQueue prop
 */
export function withPostsQueue(Component) {
  class WithPostsQueue extends React.Component {
    render() {
      return (
        <PostsQueueContext.Consumer>
          {(context) => {
            if (!context) {
              logError("withPostsQueue must be used within PostsQueueProvider");
              return null;
            }
            return <Component {...this.props} postsQueue={context} />;
          }}
        </PostsQueueContext.Consumer>
      );
    }
  }

  WithPostsQueue.displayName = `WithPostsQueue(${Component.displayName || Component.name || "Component"})`;

  return WithPostsQueue;
}
