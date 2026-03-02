import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./core/App.jsx";
import ErrorBoundary from "./shared/components/feedback/ErrorBoundary.jsx";

createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
