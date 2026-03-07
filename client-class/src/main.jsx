import { createRoot } from "react-dom/client";

import App from "./core/App.jsx";
import ErrorBoundary from "./modules/social/features/shared/feedback/ErrorBoundary.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
