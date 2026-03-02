import React from "react";
import ErrorBoundary from "./ErrorBoundary";

/**
 * HOC to wrap components with error boundary
 * Separated from ErrorBoundary for Fast Refresh compatibility
 */
export function withErrorBoundary(WrappedComponent, fallback = null) {
  const displayName =
    WrappedComponent.displayName || WrappedComponent.name || "Component";

  function WithErrorBoundary(props) {
    return (
      <ErrorBoundary fallback={fallback}>
        <WrappedComponent {...props} />
      </ErrorBoundary>
    );
  }

  WithErrorBoundary.displayName = `WithErrorBoundary(${displayName})`;

  return WithErrorBoundary;
}

export default withErrorBoundary;
