import React, { Component, createContext } from "react";

import PropTypes from "prop-types";

import { postsService } from "../services/postsService";
import socketService from "../services/socketService";
import { handleError } from "../utils/errorHandler";
import { logError } from "../utils/logger";

const PostsQueueContext = createContext();

class PostsQueueProvider extends Component {
  constructor(props) {
    super(props);

    this.state = {
      queueStatus: null,
      tasks: [],
      activeTasks: [],
      completedTasks: [],
      failedTasks: [],
      totalPosts: 0,
      processedPosts: 0,
      failedPosts: 0,
      queueProgress: 0,
      currentTask: null,
      isLoading: false,
      isCreatingTask: false,
      error: null,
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

  safeSetState = (state, callback) => {
    if (this._isMounted) {
      this.setState(state, callback);
    }
  };

  setupSocketListeners = () => {
    socketService.connect();

    const unsubStatus = socketService.on("queue:status", (data) => {
      this.safeSetState({
        queueStatus: data,
        isConnected: true,
        lastUpdate: new Date().toISOString(),
      });
    });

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

    const unsubComplete = socketService.on("queue:task:complete", (data) => {
      this.handleTaskComplete(data);
    });

    const unsubFailed = socketService.on("queue:task:failed", (data) => {
      this.handleTaskFailed(data);
    });

    const unsubConnect = socketService.on("connect", () => {
      this.safeSetState({ isConnected: true });
      this.loadQueueStatus();
    });

    const unsubDisconnect = socketService.on("disconnect", () => {
      this.safeSetState({ isConnected: false });
    });

    this.socketUnsubscribes = [
      unsubStatus,
      unsubProgress,
      unsubComplete,
      unsubFailed,
      unsubConnect,
      unsubDisconnect,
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

  getTaskDetails = async (taskId) => {
    try {
      const response = await postsService.getTaskDetails(taskId);
      return { success: true, task: response.data.task };
    } catch (error) {
      const errorInfo = handleError(error, { action: "getTaskDetails" });
      return { success: false, error: errorInfo.message };
    }
  };

  clearCompletedTasks = () => {
    this.safeSetState({
      completedTasks: [],
      tasks: this.state.tasks.filter((t) => t.status !== "completed"),
    });
  };

  clearError = () => {
    this.safeSetState({ error: null });
  };

  render() {
    const value = {
      data: {
        queueStatus: this.state.queueStatus,
        tasks: this.state.tasks,
        activeTasks: this.state.activeTasks,
        completedTasks: this.state.completedTasks,
        failedTasks: this.state.failedTasks,
        currentTask: this.state.currentTask,
      },
      stats: {
        totalPosts: this.state.totalPosts,
        processedPosts: this.state.processedPosts,
        failedPosts: this.state.failedPosts,
        queueProgress: this.state.queueProgress,
      },
      ui: {
        isLoading: this.state.isLoading,
        isCreatingTask: this.state.isCreatingTask,
        error: this.state.error,
        isConnected: this.state.isConnected,
        lastUpdate: this.state.lastUpdate,
      },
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

function withPostsQueue(WrappedComponent) {
  class WithPostsQueue extends React.Component {
    render() {
      return (
        <PostsQueueContext.Consumer>
          {(context) => {
            if (!context) {
              logError("withPostsQueue must be used within PostsQueueProvider");
              return null;
            }
            return <WrappedComponent {...this.props} postsQueue={context} />;
          }}
        </PostsQueueContext.Consumer>
      );
    }
  }

  WithPostsQueue.displayName = `WithPostsQueue(${WrappedComponent.displayName || WrappedComponent.name || "Component"})`;

  return WithPostsQueue;
}

export { PostsQueueContext, PostsQueueProvider, withPostsQueue };
