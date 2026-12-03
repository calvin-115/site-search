import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import type { Api } from "../../preload";
import App from "./App";
import "./globals.css";

declare global {
  interface Window {
    api: Api;
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
