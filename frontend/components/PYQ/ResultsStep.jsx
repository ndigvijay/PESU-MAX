import React, { useEffect, useMemo } from "react";
import { Alert, Box, Button, Checkbox, Typography } from "@mui/material";
import { useDispatch, useSelector } from "react-redux";
import {
  clearPyqSelection,
  downloadPyq,
  downloadSelectedPyqsZip,
  openPyq,
  searchPyqs,
  selectCanFilterYearLocally,
  selectPyqPage,
  selectVisiblePyqs,
  setSearchQuery,
  setSelectedPyqs,
  togglePyqSelection
} from "../../redux/pyqSlice.js";
import theme from "../../Themes/theme.jsx";
import { checkboxSx } from "../../styles/styles.js";
import { subjectNameForCourseQuery } from "../../../src/helpers/libraryPaperLinks.js";
import PyqBulkActionBar from "./PyqBulkActionBar.jsx";
import PyqLoading from "./PyqLoading.jsx";
import PyqPagination from "./PyqPagination.jsx";
import PyqResultRow from "./PyqResultRow.jsx";
import PyqSearchBar from "./PyqSearchBar.jsx";
import { emptyStateSx, errorAlertSx, textButtonSx } from "./pyqStyles.js";

const summarySx = { fontSize: "12px", color: theme.colors.textMuted };

const ResultsStep = () => {
  const dispatch = useDispatch();
  const {
    selectedCourse,
    selectedPyqs,
    searchQuery,
    totalResults,
    resultsComplete,
    lastQuery,
    lastSearchYear,
    selectedYear,
    searchLoading,
    searchError,
    loadMoreError,
    downloadingItemId,
    openingItemId,
    bulkDownloading,
    downloadError,
    bulkDownloadError
  } = useSelector((state) => state.pyq);
  const visibleResults = useSelector(selectVisiblePyqs);
  const { page, results: pageResults } = useSelector(selectPyqPage);
  const canFilterYearLocally = useSelector(selectCanFilterYearLocally);

  useEffect(() => {
    if (searchQuery.trim() && !lastQuery && !searchLoading && !searchError) {
      dispatch(searchPyqs({
        query: searchQuery.trim(),
        year: selectedYear,
        subjectName: subjectNameForCourseQuery(searchQuery.trim(), selectedCourse)
      }));
    }
  }, []);

  const selectableResults = useMemo(
    () => visibleResults.filter((item) => item.canDownload),
    [visibleResults]
  );

  const selectedCount = useMemo(
    () => selectableResults.filter((item) => selectedPyqs[item.id]).length,
    [selectableResults, selectedPyqs]
  );

  const alternateSearch = useMemo(() => {
    if (!selectedCourse || !lastQuery) {
      return null;
    }

    const { searchCode = "", subjectName = "" } = selectedCourse;
    const searchedQuery = lastQuery.toLowerCase();
    if (searchCode && subjectName && searchedQuery === searchCode.toLowerCase()) {
      return { label: "Search by name", query: subjectName };
    }
    if (searchCode && subjectName && searchedQuery === subjectName.toLowerCase()) {
      return { label: "Search by code", query: searchCode };
    }
    return null;
  }, [selectedCourse, lastQuery]);

  const allSelectableSelected =
    selectableResults.length > 0 && selectedCount === selectableResults.length;

  const resultsByYear = useMemo(() => {
    const groups = new Map();
    pageResults.forEach((item) => {
      const year = item.year || "Year not listed";
      groups.set(year, [...(groups.get(year) || []), item]);
    });
    return [...groups];
  }, [pageResults]);

  const busy = searchLoading || bulkDownloading;
  const paperCount = `${visibleResults.length} paper${visibleResults.length === 1 ? "" : "s"}`;
  const selectAllLabel = resultsComplete
    ? `Select all · ${paperCount}`
    : `Select all ${selectableResults.length} loaded · ${totalResults} found`;
  const shownYear = canFilterYearLocally ? selectedYear : lastSearchYear;

  const handleDownload = (item) => {
    dispatch(downloadPyq(item));
  };

  const handleOpen = (item) => {
    dispatch(openPyq(item));
  };

  const handleToggleSelectAll = () => {
    if (allSelectableSelected) {
      dispatch(clearPyqSelection());
      return;
    }

    const nextSelection = {};
    selectableResults.forEach((item) => {
      nextSelection[item.id] = true;
    });
    dispatch(setSelectedPyqs(nextSelection));
  };

  const handleBulkDownload = () => {
    const selectedItems = selectableResults.filter((item) => selectedPyqs[item.id]);

    if (selectedItems.length === 0) {
      return;
    }

    dispatch(
      downloadSelectedPyqsZip({
        items: selectedItems,
        query: lastQuery || searchQuery || selectedCourse?.subjectName || "PYQs"
      })
    );
  };

  const handleAlternateSearch = () => {
    dispatch(setSearchQuery(alternateSearch.query));
    dispatch(searchPyqs({
      query: alternateSearch.query,
      year: selectedYear,
      subjectName: subjectNameForCourseQuery(alternateSearch.query, selectedCourse)
    }));
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
      <PyqSearchBar />

      {searchError && <Alert severity="error" sx={errorAlertSx}>{searchError}</Alert>}
      {downloadError && <Alert severity="error" sx={errorAlertSx}>{downloadError}</Alert>}
      {bulkDownloadError && <Alert severity="error" sx={errorAlertSx}>{bulkDownloadError}</Alert>}

      {searchLoading && <PyqLoading compact />}

      {!searchLoading && (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "8px",
            flexShrink: 0,
            minHeight: "36px",
            borderTop: `1px solid ${theme.colors.line}`,
            borderBottom: `1px solid ${theme.colors.line}`
          }}
        >
          {pageResults.length > 0 ? (
            <Box
              component="label"
              sx={{ display: "flex", alignItems: "center", gap: "10px", margin: 0, paddingLeft: "8px", cursor: "pointer" }}
            >
              <Checkbox
                size="small"
                checked={allSelectableSelected}
                indeterminate={selectedCount > 0 && !allSelectableSelected}
                disabled={busy || selectableResults.length === 0}
                onChange={handleToggleSelectAll}
                sx={checkboxSx}
              />
              <Typography sx={summarySx}>{selectAllLabel}</Typography>
            </Box>
          ) : (
            <Typography sx={summarySx}>
              {lastQuery ? paperCount : "Search a course code or custom title to view PYQs"}
            </Typography>
          )}
          {alternateSearch && (
            <Button size="small" onClick={handleAlternateSearch} disabled={busy} sx={textButtonSx}>
              {alternateSearch.label}
            </Button>
          )}
        </Box>
      )}

      <Box key={page} sx={{ flex: 1, minHeight: 0, overflowY: "auto", paddingBottom: "8px" }}>
        {resultsByYear.map(([year, items]) => (
          <Box key={year}>
            <Typography
              sx={{ fontSize: "12px", fontWeight: 700, color: theme.colors.textMuted, padding: "8px 8px 6px" }}
            >
              {year}
            </Typography>
            {items.map((item) => (
              <PyqResultRow
                key={item.id}
                item={item}
                courseName={selectedCourse?.subjectName}
                selected={Boolean(selectedPyqs[item.id])}
                downloading={downloadingItemId === item.id}
                opening={openingItemId === item.id}
                busy={busy}
                onToggleSelection={(itemId) => dispatch(togglePyqSelection(itemId))}
                onOpen={handleOpen}
                onDownload={handleDownload}
              />
            ))}
          </Box>
        ))}

        {!searchLoading && lastQuery && pageResults.length === 0 && !searchError && (
          <Typography sx={emptyStateSx}>
            {shownYear
              ? `No PYQs found for ${shownYear}. Try another year.`
              : "No PYQs found for this search."}
          </Typography>
        )}

        {loadMoreError && (
          <Alert severity="error" sx={{ ...errorAlertSx, marginTop: "10px", marginBottom: 0 }}>
            {loadMoreError}
          </Alert>
        )}
      </Box>

      {pageResults.length > 0 && <PyqPagination />}

      {(selectedCount > 0 || bulkDownloading) && (
        <PyqBulkActionBar
          selectedCount={selectedCount}
          bulkDownloading={bulkDownloading}
          disabled={busy}
          onClear={() => dispatch(clearPyqSelection())}
          onDownload={handleBulkDownload}
        />
      )}
    </Box>
  );
};

export default ResultsStep;
