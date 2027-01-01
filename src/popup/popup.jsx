import React from "react";
import { createRoot } from "react-dom/client";
import PopupApp from "../../frontend/PopupApp.jsx";
import { initPopupTheme } from "./popupTheme.js";
import { save } from "../utils/storage.js";
import { TOOLBAR_ICON_CLICKED_KEY } from "../utils/storageKeys.js";

save(TOOLBAR_ICON_CLICKED_KEY, true).catch(() => {});
initPopupTheme();
createRoot(document.getElementById("root")).render(<PopupApp />);
