import React from "react";
import { Box, Typography } from "@mui/material";
import {
  newLabelSx,
  settingsRowNewSx,
  settingsRowSx,
  settingsRowTextSx,
  settingsRowTitleSx,
  settingsRowDescriptionSx,
} from "../../styles/styles.js";

// Settings card: text left, control right.
const SettingsRow = ({ title, description, isNew = false, children }) => (
  <Box sx={isNew ? settingsRowNewSx : settingsRowSx}>
    <Box sx={settingsRowTextSx}>
      <Typography sx={settingsRowTitleSx}>
        {title}
        {isNew && <Box component="span" sx={newLabelSx}>NEW</Box>}
      </Typography>
      <Typography variant="body2" sx={settingsRowDescriptionSx}>
        {description}
      </Typography>
    </Box>
    {children}
  </Box>
);

export default SettingsRow;
