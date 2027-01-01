import { useEffect, useState, useSyncExternalStore } from "react";
import { useDispatch } from "react-redux";
import { closeSidebar } from "../../redux/sidebarSlice.js";
import {
  MENU_REORDER_STATE_ACTION,
  START_MENU_EDIT_ACTION,
  getMenuReorderSnapshot,
  startMenuEdit,
  subscribeToMenuReorder,
} from "../../../src/content/menuReorder/index.js";
import { sendToActiveTab } from "../../../src/services/academyTab.js";
import { IS_EXTENSION_PAGE } from "../../../src/utils/extensionPage.js";

const UNAVAILABLE = { canReorder: false, isEditing: false };

function usePageMenuReorder() {
  const dispatch = useDispatch();
  const snapshot = useSyncExternalStore(
    subscribeToMenuReorder,
    getMenuReorderSnapshot,
    getMenuReorderSnapshot
  );

  const startEdit = () => {
    if (startMenuEdit()) dispatch(closeSidebar());
  };

  return { ...snapshot, startEdit };
}

function usePopupMenuReorder() {
  const [state, setState] = useState(UNAVAILABLE);

  useEffect(() => {
    let stale = false;
    sendToActiveTab({ action: MENU_REORDER_STATE_ACTION })
      .then((snapshot) => {
        if (!stale) setState(snapshot || UNAVAILABLE);
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, []);

  const startEdit = async () => {
    const started = await sendToActiveTab({ action: START_MENU_EDIT_ACTION }).catch(() => false);
    if (started) window.close();
    else setState(UNAVAILABLE);
  };

  return { ...state, startEdit };
}

export default IS_EXTENSION_PAGE ? usePopupMenuReorder : usePageMenuReorder;
