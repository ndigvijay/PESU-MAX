import React from "react";
import { Box, Button, Typography } from "@mui/material";
import { useDispatch, useSelector } from "react-redux";
import { loadMorePyqs, selectPyqPage, showPyqPage } from "../../redux/pyqSlice.js";
import theme from "../../Themes/theme.jsx";
import { SHORT_PANEL_QUERY, textButtonSx } from "./pyqStyles.js";

const PyqPagination = () => {
  const dispatch = useDispatch();
  const {
    resultsComplete,
    nextPageCursor,
    searchLoading,
    loadingMore,
    bulkDownloading
  } = useSelector((state) => state.pyq);
  const { page, pageCount } = useSelector(selectPyqPage);

  const busy = searchLoading || bulkDownloading || loadingMore;
  const canLoadMore = !resultsComplete && Boolean(nextPageCursor);
  const hasNextPage = page < pageCount || canLoadMore;

  if (page <= 1 && !hasNextPage) {
    return null;
  }

  const handleNextPage = () => {
    if (busy || !hasNextPage) {
      return;
    }

    if (page < pageCount) {
      dispatch(showPyqPage(page + 1));
      return;
    }

    dispatch(loadMorePyqs());
  };

  const handlePreviousPage = () => {
    if (page <= 1 || busy) {
      return;
    }

    dispatch(showPyqPage(page - 1));
  };

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "1fr auto 1fr",
        alignItems: "center",
        gap: "8px",
        flexShrink: 0,
        padding: "6px 0",
        borderTop: `1px solid ${theme.colors.line}`,
        [SHORT_PANEL_QUERY]: { padding: "2px 0" }
      }}
    >
      <Button
        size="small"
        onClick={handlePreviousPage}
        disabled={page <= 1 || busy}
        sx={{ ...textButtonSx, justifySelf: "start" }}
      >
        Previous
      </Button>

      <Typography sx={{ fontSize: "12px", color: theme.colors.textMuted }}>
        {loadingMore ? "Loading..." : `Page ${page}${resultsComplete ? ` of ${pageCount}` : ""}`}
      </Typography>

      <Button
        size="small"
        onClick={handleNextPage}
        disabled={busy || !hasNextPage}
        sx={{ ...textButtonSx, justifySelf: "end" }}
      >
        Next
      </Button>
    </Box>
  );
};

export default PyqPagination;
