import React from "react";
import { useSelector } from "react-redux";
import { Typography } from "@mui/material";
import { selectSelectionSummary } from "../../redux/courseMaterialSlice.js";
import theme from "../../Themes/theme.jsx";

const countLabel = (count, singular, plural) => `${count} ${count === 1 ? singular : plural}`;

const SelectionSummary = () => {
  const { courses, units, classes } = useSelector(selectSelectionSummary);
  const hasSelection = classes > 0;

  return (
    <Typography
      role="status"
      sx={{
        flexShrink: 0,
        fontSize: '12px',
        lineHeight: 1.4,
        fontWeight: hasSelection ? 600 : 400,
        color: hasSelection ? theme.colors.primary : theme.colors.textMuted
      }}
    >
      {hasSelection
        ? `Selected: ${[
            countLabel(courses, 'course', 'courses'),
            countLabel(units, 'unit', 'units'),
            countLabel(classes, 'class', 'classes')
          ].join(', ')}`
        : 'Nothing selected'}
    </Typography>
  );
};

export default SelectionSummary;
