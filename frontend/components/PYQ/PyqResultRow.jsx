import React, { useState } from "react";
import { Box, Checkbox, CircularProgress, Collapse, IconButton, Typography } from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import VisibilityIcon from "@mui/icons-material/Visibility";
import theme from "../../Themes/theme.jsx";
import { checkboxSx } from "../../styles/styles.js";
import { isSameSubject, pyqHeading, pyqSubjectName } from "../../../src/helpers/pyqTitle.js";
import { rowIconButtonSx } from "./pyqStyles.js";

const metaSx = { fontSize: "11px", color: theme.colors.textMuted, lineHeight: 1.5 };

const PyqResultRow = ({
  item,
  courseName,
  selected,
  downloading,
  opening,
  busy,
  onToggleSelection,
  onOpen,
  onDownload
}) => {
  const [expanded, setExpanded] = useState(false);
  const heading = pyqHeading(item);
  const subject = pyqSubjectName(item.title);
  const showSubject = heading !== item.title && subject && !isSameSubject(subject, courseName);
  const subtitle = [item.courseCode, showSubject && subject, !item.canDownload && "PDF not available"].filter(Boolean).join(" · ");
  const selectable = item.canDownload && !busy;

  return (
    <Box
      sx={{
        borderRadius: "8px",
        border: `1px solid ${selected ? theme.colors.primary : theme.colors.cardBorder}`,
        marginBottom: "6px",
        padding: "5px 4px 5px 7px",
        backgroundColor: selected ? theme.colors.primaryLight : "transparent",
        "&:hover": { backgroundColor: selected ? theme.colors.primaryLight : theme.colors.secondaryLight }
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: "4px" }}>
        <Box
          component="label"
          sx={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            flex: 1,
            minWidth: 0,
            margin: 0,
            cursor: selectable ? "pointer" : "default"
          }}
        >
          <Checkbox
            size="small"
            checked={selected}
            disabled={!selectable}
            onChange={() => onToggleSelection(item.id)}
            sx={checkboxSx}
          />
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontSize: "13px",
                fontWeight: 600,
                lineHeight: 1.35,
                color: theme.colors.secondary,
                overflowWrap: "anywhere"
              }}
            >
              {heading}
            </Typography>
            {subtitle && <Typography sx={metaSx}>{subtitle}</Typography>}
          </Box>
        </Box>

        <IconButton
          size="small"
          aria-label={`Details of ${heading}`}
          aria-expanded={expanded}
          title="Details"
          onClick={() => setExpanded(!expanded)}
          sx={rowIconButtonSx}
        >
          <ExpandMoreIcon
            fontSize="small"
            sx={{ transform: expanded ? "rotate(180deg)" : "none", transition: "transform 0.2s ease" }}
          />
        </IconButton>
        <IconButton
          size="small"
          aria-label={`${opening ? "Opening" : "View"} ${heading}`}
          title="View"
          onClick={() => onOpen(item)}
          disabled={!item.canDownload || opening}
          sx={rowIconButtonSx}
        >
          {opening
            ? <CircularProgress size={20} sx={{ color: theme.colors.primary }} />
            : <VisibilityIcon fontSize="small" />}
        </IconButton>
        <IconButton
          size="small"
          aria-label={`${downloading ? "Downloading" : "Download"} ${heading}`}
          title="Download"
          onClick={() => onDownload(item)}
          disabled={!selectable || downloading}
          sx={rowIconButtonSx}
        >
          {downloading
            ? <CircularProgress size={20} sx={{ color: theme.colors.primary }} />
            : <DownloadIcon fontSize="small" />}
        </IconButton>
      </Box>

      <Collapse in={expanded} timeout="auto" unmountOnExit>
        <Box
          sx={{
            margin: "6px 8px 6px 32px",
            paddingTop: "6px",
            borderTop: `1px solid ${theme.colors.line}`,
            overflowWrap: "anywhere"
          }}
        >
          <Typography sx={{ ...metaSx, color: theme.colors.text, marginBottom: "4px" }}>{item.title}</Typography>
          <Typography sx={metaSx}>Call No: {item.callNo || "N/A"}</Typography>
          <Typography sx={metaSx}>Year/Ed: {item.yearEdition?.replace(/[\s,]+$/, "") || "N/A"}</Typography>
          <Typography sx={metaSx}>ID: {item.recordId || "N/A"}</Typography>
        </Box>
      </Collapse>
    </Box>
  );
};

export default PyqResultRow;
