import React, { useState } from "react";
import { Provider } from "react-redux";
import { Alert, Box, Button, CircularProgress } from "@mui/material";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import PowerSettingsNewIcon from "@mui/icons-material/PowerSettingsNew";
import { store } from "./redux/store.jsx";
import theme from "./Themes/theme.jsx";
import { popupSecondaryButtonSx } from "./styles/styles.js";
import useStoredSetting from "./components/Settings/useStoredSetting.js";
import PopupNotice from "./components/Popup/PopupNotice.jsx";
import PopupPanel from "./components/Popup/PopupPanel.jsx";
import useAcademyTabActive from "./components/Popup/useAcademyTabActive.js";
import { goToAcademyTab } from "../src/services/academyTab.js";
import { TOOLBAR_POPUP_KEY } from "../src/utils/storageKeys.js";

const PopupContent = () => {
  const academyTabActive = useAcademyTabActive();
  const toolbarPopup = useStoredSetting(TOOLBAR_POPUP_KEY, false, "toolbar setting");
  const [tabError, setTabError] = useState("");

  const handleGoToAcademy = async () => {
    setTabError("");
    try {
      await goToAcademyTab();
      window.close();
    } catch (error) {
      setTabError("Could not open PESU Academy. Please try again.");
    }
  };

  if (academyTabActive === false) {
    return (
      <PopupNotice
        title="Go to PESU Academy to activate PESU-MAX"
        description="PESU-MAX only works on www.pesuacademy.com."
        actionLabel="Go to PESU Academy"
        actionIcon={<OpenInNewIcon />}
        onAction={handleGoToAcademy}
        error={tabError}
      />
    );
  }

  if (!toolbarPopup.ready && toolbarPopup.error) {
    return (
      <Alert
        severity="error"
        sx={{ margin: "16px" }}
        action={
          <Button variant="contained" disableElevation size="small" sx={popupSecondaryButtonSx} onClick={toolbarPopup.retry}>
            Retry
          </Button>
        }
      >
        {toolbarPopup.error}
      </Alert>
    );
  }

  if (academyTabActive === null || !toolbarPopup.ready) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", padding: "48px" }}>
        <CircularProgress size={28} aria-label="Loading PESU-MAX" sx={{ color: theme.colors.primary }} />
      </Box>
    );
  }

  if (toolbarPopup.value !== true) {
    return (
      <PopupNotice
        title="PESU-MAX is set to the sidebar"
        description="Switch to the toolbar to use PESU-MAX here instead of the sidebar. You can switch back in Settings."
        actionLabel="Turn on"
        actionIcon={<PowerSettingsNewIcon />}
        onAction={() => toolbarPopup.update(true)}
        busy={toolbarPopup.saving}
        error={toolbarPopup.error}
      />
    );
  }

  return <PopupPanel />;
};

const PopupApp = () => (
  <Provider store={store}>
    <Box component="main" sx={{ backgroundColor: theme.colors.surface, color: theme.colors.text }}>
      <PopupContent />
    </Box>
  </Provider>
);

export default PopupApp;
