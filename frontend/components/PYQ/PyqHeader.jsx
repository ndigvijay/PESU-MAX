import React from "react";
import { Box, IconButton, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import theme from "../../Themes/theme.jsx";
import { SHORT_PANEL_QUERY } from "./pyqStyles.js";

const PyqHeader = ({ onBack, title = "Download PYQs", subtitle = "" }) => (
  <Box
    sx={{
      display: "flex",
      alignItems: "center",
      gap: "8px",
      padding: "12px 0",
      marginLeft: "-8px",
      [SHORT_PANEL_QUERY]: { padding: "4px 0" }
    }}
  >
    <IconButton aria-label="Back" onClick={onBack} sx={{ color: theme.colors.secondary }}>
      <ArrowBackIcon />
    </IconButton>
    <Box sx={{ minWidth: 0 }}>
      <Typography
        variant="h6"
        noWrap
        title={title}
        sx={{ fontWeight: "bold", color: theme.colors.secondary, ...(subtitle && { lineHeight: 1.3 }) }}
      >
        {title}
      </Typography>
      {subtitle && (
        <Typography noWrap sx={{ fontSize: "12px", color: theme.colors.textMuted }}>
          {subtitle}
        </Typography>
      )}
    </Box>
  </Box>
);

export default PyqHeader;
