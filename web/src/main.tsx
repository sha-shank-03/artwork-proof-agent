import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { currentTheme, showTheme } from "./theme";
import "./theme.css";
import "./run.css";
import "./views.css";
import "./home.css";
import "./hero.css";

// Before the first render, so the page never flashes the wrong theme.
showTheme(currentTheme());
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
