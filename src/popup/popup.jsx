import React from "react";
import { createRoot } from "react-dom/client";
import PopupApp from "../../frontend/PopupApp.jsx";
import { initPopupTheme } from "./popupTheme.js";

initPopupTheme();
createRoot(document.getElementById("root")).render(<PopupApp />);
