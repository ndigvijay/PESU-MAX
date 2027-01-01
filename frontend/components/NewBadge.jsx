import React from "react";
import { Badge } from "@mui/material";
import { newBadgeSx } from "../styles/styles.js";

const NewBadge = ({ children, hidden = false, sx }) => (
  <Badge badgeContent="NEW" overlap="circular" invisible={hidden} sx={[newBadgeSx, sx]}>
    {children}
  </Badge>
);

export default NewBadge;
