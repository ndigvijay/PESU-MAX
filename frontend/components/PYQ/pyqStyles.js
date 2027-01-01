import theme from "../../Themes/theme.jsx";
import { snackbarAlertSx } from "../../styles/styles.js";

export const SHORT_PANEL_QUERY = "@media (max-height: 600px)";

export const rowCardSx = {
  padding: "12px",
  borderRadius: "12px",
  backgroundColor: theme.colors.secondaryLight,
  border: `1px solid ${theme.colors.line}`,
  marginBottom: "10px"
};

export const clickableRowCardSx = {
  ...rowCardSx,
  cursor: "pointer",
  "&:hover": {
    backgroundColor: theme.colors.primaryLight
  }
};

export const errorAlertSx = {
  marginBottom: "10px",
  fontSize: "12px"
};

export const textButtonSx = {
  flexShrink: 0,
  minWidth: 0,
  padding: "4px 8px",
  fontSize: "12px",
  fontWeight: 600,
  textTransform: "none",
  color: theme.colors.primary,
  "&:hover": { backgroundColor: theme.colors.primaryLight },
  "&.Mui-disabled": { color: theme.colors.textDisabled, opacity: 0.5 }
};

export const rowIconButtonSx = {
  padding: "6px",
  "& .MuiSvgIcon-root": { color: theme.colors.primary },
  "&:hover": { backgroundColor: theme.colors.primaryLight },
  "&.Mui-disabled": { opacity: 0.5 },
  "&.Mui-disabled .MuiSvgIcon-root": { color: theme.colors.textDisabled }
};

export const successSnackbarAlertSx = snackbarAlertSx.success;

export const stepHintSx = { fontSize: "13px", color: theme.colors.textMuted, marginBottom: "8px" };

export const emptyStateSx = {
  fontSize: "13px",
  color: theme.colors.textSoft,
  textAlign: "center",
  marginTop: "20px"
};

export const LOADING_TEXT = "fetching resources from library";
export const PYQ_YEAR_OPTIONS = [
  { value: "", label: "All years" },
  ...Array.from({ length: 5 }, (_, index) => {
    const year = String(new Date().getFullYear() - index);
    return { value: year, label: year };
  })
];
