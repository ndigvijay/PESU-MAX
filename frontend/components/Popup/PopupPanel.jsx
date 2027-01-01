import React, { useEffect, useState } from "react";
import { useDispatch, useStore } from "react-redux";
import { Alert, Box, Button, CircularProgress } from "@mui/material";
import theme from "../../Themes/theme.jsx";
import { popupPrimaryButtonSx } from "../../styles/styles.js";
import { syncMaterialDownload } from "../../redux/courseMaterialSlice.js";
import { syncPyqDownload } from "../../redux/pyqSlice.js";
import { persistPopupSession, restorePopupSession } from "../../redux/popupSession.js";
import { PESU_SESSION_EXPIRED_KEY } from "../../../src/helpers/pesuAPI.js";
import { DOWNLOAD_FINISHED } from "../../../src/helpers/downloadStatus.js";
import { reloadActiveTab } from "../../../src/services/academyTab.js";
import { clearDownloadStatus, subscribeToDownloadStatus } from "../../../src/services/downloadStatusService.js";
import { remove } from "../../../src/utils/storage.js";
import { MATERIAL_DOWNLOAD_STATUS_KEY, PYQ_DOWNLOAD_STATUS_KEY } from "../../../src/utils/storageKeys.js";
import useStoredSetting from "../Settings/useStoredSetting.js";
import AppPanel from "../AppPanel.jsx";

const PopupPanel = () => {
  const dispatch = useDispatch();
  const store = useStore();
  const [restored, setRestored] = useState(false);
  const [reloadError, setReloadError] = useState("");
  const sessionExpired = useStoredSetting(PESU_SESSION_EXPIRED_KEY, false, "session status");

  useEffect(() => {
    let stale = false;
    let stopPersisting = null;

    restorePopupSession(store).finally(() => {
      if (stale) return;
      stopPersisting = persistPopupSession(store);
      setRestored(true);
    });

    return () => {
      stale = true;
      stopPersisting?.();
    };
  }, [store]);

  useEffect(() => {
    if (!restored) return undefined;

    const unsubscribeMaterial = subscribeToDownloadStatus(MATERIAL_DOWNLOAD_STATUS_KEY, (status) => {
      dispatch(syncMaterialDownload(status));
    });
    const unsubscribePyq = subscribeToDownloadStatus(PYQ_DOWNLOAD_STATUS_KEY, (status) => {
      dispatch(syncPyqDownload(status));
      if (status.state === DOWNLOAD_FINISHED) clearDownloadStatus(PYQ_DOWNLOAD_STATUS_KEY);
    });

    return () => {
      unsubscribeMaterial();
      unsubscribePyq();
    };
  }, [restored, dispatch]);

  const handleReload = async () => {
    setReloadError("");
    try {
      await remove(PESU_SESSION_EXPIRED_KEY);
      await reloadActiveTab();
      window.close();
    } catch (error) {
      setReloadError("Could not reload the page. Please reload it yourself.");
    }
  };

  return (
    <Box sx={{ height: "840px" }}>
      <Box sx={{ position: "fixed", inset: 0, display: "flex", flexDirection: "column" }}>
        {(sessionExpired.value === true || reloadError) && (
          <Alert
            severity="warning"
            sx={{ borderRadius: 0, fontSize: "12px", alignItems: "center" }}
            action={
              <Button variant="contained" disableElevation size="small" sx={popupPrimaryButtonSx} onClick={handleReload}>
                Reload page
              </Button>
            }
          >
            {reloadError || "Your PESU Academy session has expired. Reload the page and log in again if prompted."}
          </Alert>
        )}
        <Box sx={{ flex: 1, minHeight: 0 }}>
          {restored ? (
            <AppPanel compact />
          ) : (
            <Box sx={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <CircularProgress size={28} aria-label="Loading PESU-MAX" sx={{ color: theme.colors.primary }} />
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default PopupPanel;
