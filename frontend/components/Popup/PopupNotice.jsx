import React from "react";
import { Alert, Box, Button, Typography } from "@mui/material";
import theme from "../../Themes/theme.jsx";
import { popupPrimaryButtonSx } from "../../styles/styles.js";
import PesuMaxMark from "../PesuMaxMark.jsx";

const PopupNotice = ({ title, description, actionLabel, actionIcon, onAction, busy = false, error }) => (
  <Box
    sx={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: "12px",
      padding: "28px 24px",
      textAlign: "center",
    }}
  >
    <PesuMaxMark size={72} />
    <Typography component="h1" sx={{ color: theme.colors.secondary, fontWeight: 700, fontSize: "16px" }}>
      {title}
    </Typography>
    <Typography sx={{ color: theme.colors.textMuted, fontSize: "13px", lineHeight: 1.5 }}>
      {description}
    </Typography>
    <Button
      variant="contained"
      disableElevation
      onClick={onAction}
      disabled={busy}
      startIcon={actionIcon}
      sx={{ ...popupPrimaryButtonSx, fontSize: "13px" }}
    >
      {actionLabel}
    </Button>
    {error && (
      <Alert severity="error" sx={{ fontSize: "12px", textAlign: "left" }}>
        {error}
      </Alert>
    )}
  </Box>
);

export default PopupNotice;
