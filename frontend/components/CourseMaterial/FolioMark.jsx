import React from "react";
import { Box } from "@mui/material";

export default function FolioMark() {
  return (
    <Box component="span" aria-hidden="true" sx={{
      display: "inline-flex", alignItems: "center", gap: "3px",
      textTransform: "none", fontWeight: 750, letterSpacing: "-0.04em"
    }}>
      <svg width="19" height="19" viewBox="0 0 128 128" focusable="false">
        <rect x="5" y="5" width="118" height="118" rx="27" fill="#121314" />
        <path d="M44 89V39h44M44 60h33M44 39l-13 13v41" fill="none" stroke="#498eae"
          strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>folio<span style={{ color: "#498eae" }}>.</span></span>
    </Box>
  );
}
