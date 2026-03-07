import React from "react";

import ErrorBoundary from "./ErrorBoundary";

const withErrorBoundary = (WrappedComponent, fallback = null) => {
  const displayName =
    WrappedComponent.displayName || WrappedComponent.name || "Component";

  const WithErrorBoundary = (props) => (
    <ErrorBoundary fallback={fallback}>
      <WrappedComponent {...props} />
    </ErrorBoundary>
  );

  WithErrorBoundary.displayName = `WithErrorBoundary(${displayName})`;

  return WithErrorBoundary;
};

export { withErrorBoundary };
export default withErrorBoundary;
