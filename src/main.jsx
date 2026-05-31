import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "../habit-tracker.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
