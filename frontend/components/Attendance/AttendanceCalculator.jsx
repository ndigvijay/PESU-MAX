import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Box,
  TextField,
  Button,
  Divider,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import { useDispatch, useSelector } from "react-redux";
import { closeCalculator } from "../../redux/attendanceSlice.js";
import theme from "../../Themes/theme.jsx";
import { dialogPaperSx, dialogTitleSx, secondaryButtonSx } from "../../styles/styles.js";
import {
  DEFAULT_ATTENDANCE_TARGET,
  attendancePercent,
  classesCanSkip,
  classesNeeded,
  meetsTarget,
  normalizeTarget,
} from "../../../src/helpers/attendanceMath.js";

const formatPercent = (value) => (value === null ? "—" : `${Math.floor(value * 10) / 10}%`);

const AttendanceCalculator = () => {
  const dispatch = useDispatch();
  const { calculatorOpen, calculatorCourse } = useSelector(
    (state) => state.attendance
  );
  const [targetInput, setTargetInput] = useState(String(DEFAULT_ATTENDANCE_TARGET));

  useEffect(() => {
    if (calculatorOpen) {
      setTargetInput(String(DEFAULT_ATTENDANCE_TARGET));
    }
  }, [calculatorOpen, calculatorCourse]);

  const handleClose = () => {
    dispatch(closeCalculator());
  };

  const handleTargetChange = (e) => {
    const { value } = e.target;
    // Keep what the user is typing (including an empty box); validate when computing.
    if (value === "" || /^\d{0,3}(\.\d{0,2})?$/.test(value)) {
      setTargetInput(value);
    }
  };

  if (!calculatorCourse) return null;

  const { attended, total, courseName, courseCode } = calculatorCourse;
  const targetPercentage = normalizeTarget(targetInput);
  const exactPercent = attendancePercent(attended, total);

  // Decide with the exact attended/total, not PESU's truncated percentage.
  const onTarget = targetPercentage !== null && meetsTarget(attended, total, targetPercentage);
  const classesCanMiss = targetPercentage !== null ? classesCanSkip(attended, total, targetPercentage) : null;
  const classesToAttend = targetPercentage !== null ? classesNeeded(attended, total, targetPercentage) : null;
  const isAboveTarget = onTarget;
  const canMaintain = onTarget;

  return (
    <Dialog
      open={calculatorOpen}
      onClose={handleClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{ sx: dialogPaperSx }}
    >
      <DialogTitle sx={dialogTitleSx}>Attendance Calculator</DialogTitle>
      <DialogContent>
        {/* Course Info */}
        <Box sx={{ marginBottom: "16px" }}>
          <Typography
            sx={{
              fontSize: "11px",
              color: theme.colors.primary,
              fontWeight: "600",
              letterSpacing: "0.5px",
            }}
          >
            {courseCode}
          </Typography>
          <Typography
            sx={{
              fontSize: "14px",
              fontWeight: "600",
              color: theme.colors.secondary,
              marginBottom: "4px",
            }}
          >
            {courseName}
          </Typography>
          <Typography sx={{ fontSize: "13px", color: theme.colors.textMuted }}>
            Current: {attended}/{total} ({formatPercent(exactPercent)})
          </Typography>
        </Box>

        <Divider sx={{ marginBottom: "16px" }} />

        {/* Target Input */}
        <Box sx={{ marginBottom: "20px" }}>
          <Typography
            sx={{
              fontSize: "13px",
              color: theme.colors.secondary,
              fontWeight: "500",
              marginBottom: "8px",
            }}
          >
            Target Percentage:
          </Typography>
          <TextField
            type="number"
            value={targetInput}
            onChange={handleTargetChange}
            size="small"
            error={targetPercentage === null}
            helperText={targetPercentage === null ? "Enter 1–100" : " "}
            inputProps={{ min: 1, max: 100, step: 1, "aria-label": "Target percentage" }}
            sx={{
              width: "100px",
              "& .MuiOutlinedInput-root": {
                "&.Mui-focused fieldset": {
                  borderColor: theme.colors.primary,
                },
              },
            }}
            InputProps={{
              endAdornment: (
                <Typography sx={{ color: theme.colors.textMuted, marginLeft: "4px" }}>%</Typography>
              ),
            }}
          />
        </Box>

        <Divider sx={{ marginBottom: "16px" }} />

        {/* Result */}
        <Box>
          {targetPercentage === null ? (
            <Typography sx={{ fontSize: "13px", color: theme.colors.textMuted }}>
              Enter a target percentage to see how many classes you can miss or need.
            </Typography>
          ) : isAboveTarget && canMaintain ? (
            <Box
              sx={{
                display: "flex",
                alignItems: "flex-start",
                gap: "12px",
                padding: "12px",
                backgroundColor: theme.colors.successTint,
                borderRadius: "8px",
                border: `1px solid ${theme.colors.successBorder}`,
              }}
            >
              <CheckCircleIcon sx={{ color: theme.colors.success, marginTop: "2px" }} />
              <Box>
                <Typography
                  sx={{
                    fontSize: "14px",
                    fontWeight: "600",
                    color: theme.colors.success,
                    marginBottom: "4px",
                  }}
                >
                  You can miss {classesCanMiss} more class{classesCanMiss !== 1 ? "es" : ""}
                </Typography>
                <Typography sx={{ fontSize: "12px", color: theme.colors.textMuted }}>
                  and still maintain {targetPercentage}% attendance
                </Typography>
              </Box>
            </Box>
          ) : (
            <Box
              sx={{
                display: "flex",
                alignItems: "flex-start",
                gap: "12px",
                padding: "12px",
                backgroundColor: theme.colors.dangerTint,
                borderRadius: "8px",
                border: `1px solid ${theme.colors.dangerBorder}`,
              }}
            >
              <ErrorIcon sx={{ color: theme.colors.danger, marginTop: "2px" }} />
              <Box>
                <Typography
                  sx={{
                    fontSize: "14px",
                    fontWeight: "600",
                    color: theme.colors.danger,
                    marginBottom: "4px",
                  }}
                >
                  {classesToAttend === Infinity
                    ? "Cannot reach 100% attendance"
                    : `You need to attend ${classesToAttend} more class${
                        classesToAttend !== 1 ? "es" : ""
                      }`}
                </Typography>
                <Typography sx={{ fontSize: "12px", color: theme.colors.textMuted }}>
                  {classesToAttend !== Infinity
                    ? `to reach ${targetPercentage}% attendance`
                    : "You have already missed some classes"}
                </Typography>
              </Box>
            </Box>
          )}
        </Box>

        {targetPercentage !== null && isAboveTarget && canMaintain && classesCanMiss > 0 && (
          <Box sx={{ marginTop: "12px" }}>
            <Typography sx={{ fontSize: "11px", color: theme.colors.textSoft, fontStyle: "italic" }}>
              After missing {classesCanMiss} class{classesCanMiss !== 1 ? "es" : ""}, your
              attendance will be {attended}/{total + classesCanMiss} (
              {formatPercent(attendancePercent(attended, total + classesCanMiss))})
            </Typography>
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ padding: "8px 24px 16px" }}>
        <Button variant="contained" onClick={handleClose} sx={secondaryButtonSx}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AttendanceCalculator;
