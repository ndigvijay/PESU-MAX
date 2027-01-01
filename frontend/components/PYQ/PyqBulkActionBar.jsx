import React from "react";
import { Box, Button, CircularProgress, Typography } from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import theme from "../../Themes/theme.jsx";
import { downloadButtonSx } from "../../styles/styles.js";
import { textButtonSx } from "./pyqStyles.js";

const PyqBulkActionBar = ({ selectedCount, bulkDownloading, disabled, onClear, onDownload }) => (
  <Box
    sx={{
      display: "flex",
      alignItems: "center",
      gap: "8px",
      flexShrink: 0,
      padding: "8px 0",
      borderTop: `1px solid ${theme.colors.line}`
    }}
  >
    <Typography role="status" sx={{ fontSize: "12px", color: theme.colors.secondary, fontWeight: 600 }}>
      {bulkDownloading ? "Preparing your papers..." : `${selectedCount} selected`}
    </Typography>
    {!bulkDownloading && (
      <Button size="small" onClick={onClear} disabled={disabled} sx={{ ...textButtonSx, color: theme.colors.textMuted }}>
        Clear
      </Button>
    )}
    <Button
      variant="contained"
      disableElevation
      size="small"
      startIcon={bulkDownloading
        ? <CircularProgress size={16} sx={{ color: theme.colors.textDisabled }} />
        : <DownloadIcon fontSize="small" />}
      onClick={onDownload}
      disabled={disabled}
      sx={{ ...downloadButtonSx, marginLeft: "auto" }}
    >
      {bulkDownloading ? "Creating ZIP" : "Download ZIP"}
    </Button>
  </Box>
);

export default PyqBulkActionBar;
