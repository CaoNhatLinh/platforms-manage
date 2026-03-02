import React from "react";
import { HiExclamationTriangle, HiArrowPath, HiWifi } from "react-icons/hi2";
import { Button } from "@/shared/components/ui";
import { logError } from "@/shared/utils/logger";

/**
 * APIErrorBoundary - Specialized error boundary for API-related errors
 * Provides better UX for network/API failures with retry functionality
 */
class APIErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorType: "unknown", // 'network', 'api', 'auth', 'unknown'
      retryCount: 0,
    };
  }

  static getDerivedStateFromError(error) {
    // Determine error type based on error message/content
    let errorType = "unknown";

    if (error.message) {
      const message = error.message.toLowerCase();
      if (
        message.includes("network") ||
        message.includes("fetch") ||
        message.includes("connection")
      ) {
        errorType = "network";
      } else if (
        message.includes("401") ||
        message.includes("403") ||
        message.includes("unauthorized")
      ) {
        errorType = "auth";
      } else if (
        message.includes("api") ||
        message.includes("server") ||
        message.includes("500") ||
        message.includes("400")
      ) {
        errorType = "api";
      }
    }

    return {
      hasError: true,
      error,
      errorType,
      retryCount: 0,
    };
  }

  componentDidCatch(error, errorInfo) {
    logError("APIErrorBoundary caught an error", error);

    // Call optional error callback
    if (this.props.onError) {
      this.props.onError(error, errorInfo, this.state.errorType);
    }
  }

  handleRetry = () => {
    const maxRetries = this.props.maxRetries || 3;

    if (this.state.retryCount < maxRetries) {
      this.setState((prevState) => ({
        hasError: false,
        error: null,
        errorType: "unknown",
        retryCount: prevState.retryCount + 1,
      }));

      // Call optional retry callback
      if (this.props.onRetry) {
        this.props.onRetry(this.state.retryCount + 1);
      }
    } else {
      // Max retries reached, show persistent error
      this.setState({
        hasError: true,
        errorType: "max_retries",
      });
    }
  };

  handleReload = () => {
    window.location.reload();
  };

  getErrorConfig = () => {
    const { errorType } = this.state;

    switch (errorType) {
      case "network":
        return {
          icon: <HiWifi className="h-8 w-8 text-orange-600" />,
          title: "Connection Problem",
          message:
            "Unable to connect to our servers. Please check your internet connection and try again.",
          bgColor: "bg-orange-50",
          iconBg: "bg-orange-100",
        };
      case "auth":
        return {
          icon: <HiExclamationTriangle className="h-8 w-8 text-red-600" />,
          title: "Authentication Required",
          message: "Your session has expired. Please log in again to continue.",
          bgColor: "bg-red-50",
          iconBg: "bg-red-100",
        };
      case "api":
        return {
          icon: <HiExclamationTriangle className="h-8 w-8 text-yellow-600" />,
          title: "Service Unavailable",
          message:
            "Our servers are experiencing issues. Please try again in a moment.",
          bgColor: "bg-yellow-50",
          iconBg: "bg-yellow-100",
        };
      case "max_retries":
        return {
          icon: <HiExclamationTriangle className="h-8 w-8 text-red-600" />,
          title: "Unable to Recover",
          message:
            "We've tried multiple times but couldn't complete this action. Please refresh the page.",
          bgColor: "bg-red-50",
          iconBg: "bg-red-100",
        };
      default:
        return {
          icon: <HiExclamationTriangle className="h-8 w-8 text-gray-600" />,
          title: "Something went wrong",
          message: "An unexpected error occurred. Please try again.",
          bgColor: "bg-gray-50",
          iconBg: "bg-gray-100",
        };
    }
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const errorConfig = this.getErrorConfig();
      const showRetry =
        this.props.showRetry !== false &&
        this.state.errorType !== "max_retries" &&
        this.state.errorType !== "auth";
      const showReload = this.props.showReload !== false;

      return (
        <div
          className={`min-h-[200px] flex items-center justify-center p-6 ${errorConfig.bgColor}`}
        >
          <div className="text-center max-w-md">
            <div
              className={`mx-auto flex items-center justify-center h-16 w-16 rounded-full mb-4 ${errorConfig.iconBg}`}
            >
              {errorConfig.icon}
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {errorConfig.title}
            </h3>
            <p className="text-sm text-gray-600 mb-4">{errorConfig.message}</p>
            {this.state.retryCount > 0 &&
              this.state.retryCount < (this.props.maxRetries || 3) && (
                <p className="text-xs text-gray-500 mb-4">
                  Attempt {this.state.retryCount} of{" "}
                  {this.props.maxRetries || 3}
                </p>
              )}
            <div className="flex gap-2 justify-center">
              {showRetry && (
                <Button
                  onClick={this.handleRetry}
                  variant="outline"
                  size="sm"
                  className="inline-flex items-center"
                >
                  <HiArrowPath className="h-4 w-4 mr-2" />
                  Try Again
                </Button>
              )}
              {showReload && (
                <Button
                  onClick={this.handleReload}
                  size="sm"
                  className="inline-flex items-center"
                >
                  <HiArrowPath className="h-4 w-4 mr-2" />
                  Reload Page
                </Button>
              )}
            </div>
            {import.meta.env.DEV && this.state.error && (
              <details className="mt-4 text-left">
                <summary className="cursor-pointer text-xs text-gray-600 hover:text-gray-800">
                  Error Details (Development)
                </summary>
                <pre className="mt-2 text-xs bg-white p-2 rounded border overflow-auto max-h-32">
                  {this.state.error.toString()}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default APIErrorBoundary;
