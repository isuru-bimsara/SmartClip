//main.tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App";
import CompactWindow from "./components/CompactWindow";

import "./index.css";

const isCompactWindow = window.location.hash === "#compact";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {isCompactWindow ? <CompactWindow /> : <App />}
  </StrictMode>
);
