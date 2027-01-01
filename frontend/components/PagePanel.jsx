import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Alert, Snackbar } from "@mui/material";
import { closeSidebar } from "../redux/sidebarSlice.js";
import { snackbarAlertSx } from "../styles/styles.js";
import { TOOLBAR_POPUP_KEY } from "../../src/utils/storageKeys.js";
import useStoredSetting from "./Settings/useStoredSetting.js";
import CircularButton from "./CircularButton.jsx";
import Sidebar from "./SideBar.jsx";

const PagePanel = () => {
  const dispatch = useDispatch();
  const isOpen = useSelector((state) => state.sidebar.isOpen);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const toolbarPopup = useStoredSetting(TOOLBAR_POPUP_KEY, false, "toolbar setting");
  const toolbarOn = toolbarPopup.ready && toolbarPopup.value === true;
  const sidebarOn = toolbarPopup.ready ? !toolbarOn : Boolean(toolbarPopup.error);

  useEffect(() => {
    if (!toolbarOn) {
      setNoticeOpen(false);
    } else if (isOpen) {
      dispatch(closeSidebar());
      setNoticeOpen(true);
    }
  }, [toolbarOn, isOpen, dispatch]);

  const closeNotice = (event, reason) => {
    if (reason !== "clickaway") setNoticeOpen(false);
  };

  return (
    <>
      {sidebarOn && <CircularButton />}
      {sidebarOn && <Sidebar />}
      <Snackbar
        open={noticeOpen}
        autoHideDuration={12000}
        onClose={closeNotice}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert severity="success" onClose={closeNotice} sx={{ ...snackbarAlertSx.success, maxWidth: "360px" }}>
          PESU-MAX now opens from its icon in the browser toolbar. If you can't see the icon, click the
          puzzle-piece Extensions button and pin PESU-MAX.
        </Alert>
      </Snackbar>
    </>
  );
};

export default PagePanel;
