import React, { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Box } from "@mui/material";

// Components
import CourseMaterialHeader from "../components/CourseMaterial/CourseMaterialHeader.jsx";
import CourseMaterialFilters from "../components/CourseMaterial/CourseMaterialFilters.jsx";
import SelectionSummary from "../components/CourseMaterial/SelectionSummary.jsx";
import CourseMaterialTable from "../components/CourseMaterial/CourseMaterialTable.jsx";
import ContentTypeDialog from "../components/CourseMaterial/ContentTypeDialog.jsx";
import MergeSlidesDialog from "../components/CourseMaterial/MergeSlidesDialog.jsx";
import DownloadProgressDialog from "../components/CourseMaterial/DownloadProgressDialog.jsx";

// Redux actions
import { 
  fetchPesuData, 
  fetchSemesters,
  setBackgroundFetchStatus,
  downloadSelectedMaterials
} from "../redux/courseMaterialSlice.js";

// Services
import {
  getBackgroundFetchStatus,
  subscribeToStorageChanges
} from "../../src/services/courseMaterialService.js";
import {
  DEFAULT_CONTENT_TYPE_SELECTION,
  DEFAULT_MERGE_SELECTION,
  MERGEABLE_CONTENT_TYPE_OPTIONS
} from "../constants/constants.js";
import useStoredSetting from "../components/Settings/useStoredSetting.js";
import { MERGE_MODE_KEY } from "../../src/utils/storageKeys.js";
import { DEFAULT_MERGE_MODE, normalizeMergeMode } from "../../src/helpers/mergeModes.js";
import { tallPopupSx } from "../styles/styles.js";

const CourseMaterial = () => {
  const dispatch = useDispatch();
  
  // Local UI state
  const [contentTypeDialogOpen, setContentTypeDialogOpen] = useState(false);
  const [mergeOptionsDialogOpen, setMergeOptionsDialogOpen] = useState(false);
  const [downloadDialogOpen, setDownloadDialogOpen] = useState(false);
  const [pendingContentTypes, setPendingContentTypes] = useState([]);
  const [contentTypeSelectionState, setContentTypeSelectionState] = useState({ ...DEFAULT_CONTENT_TYPE_SELECTION });
  const mergeModeSetting = useStoredSetting(MERGE_MODE_KEY, DEFAULT_MERGE_MODE, "Default merge mode");
  const mergeMode = normalizeMergeMode(mergeModeSetting.value);
  
  // Redux state
  const { search, semester, page, rowsPerPage, downloading, downloadResult } = useSelector(
    (state) => state.courseMaterial
  );

  // Fetch data when filters change
  useEffect(() => {
    dispatch(fetchPesuData({ search, semester, page, limit: rowsPerPage }));
  }, [dispatch, page, rowsPerPage, search, semester]);

  // Fetch semesters on mount
  useEffect(() => {
    dispatch(fetchSemesters());
  }, [dispatch]);

  // Subscribe to background fetch status and storage changes
  useEffect(() => {
    // Get initial status
    getBackgroundFetchStatus().then((status) => {
      dispatch(setBackgroundFetchStatus(status));
    });

    // Subscribe to changes
    const unsubscribe = subscribeToStorageChanges(
      (status) => dispatch(setBackgroundFetchStatus(status)),
      () => dispatch(fetchPesuData({ search, semester, page, limit: rowsPerPage }))
    );

    return unsubscribe;
  }, [dispatch, search, semester, page, rowsPerPage]);

  // Handle download button click
  const handleDownloadClick = () => {
    setContentTypeSelectionState({ ...DEFAULT_CONTENT_TYPE_SELECTION });
    setPendingContentTypes([]);
    setContentTypeDialogOpen(true);
  };

  const startDownload = (
    contentTypes,
    mergeOptions = DEFAULT_MERGE_SELECTION,
    selectedMergeMode = mergeMode
  ) => {
    if (contentTypes.length > 0) {
      setDownloadDialogOpen(true);
      dispatch(downloadSelectedMaterials({
        contentTypes,
        mergeOptions,
        mergeMode: selectedMergeMode
      }));
    }
  };

  const hasMergeableSelection = (contentTypes) =>
    MERGEABLE_CONTENT_TYPE_OPTIONS.some((option) => contentTypes.includes(option.id));

  // Handle content type dialog confirm
  const handleContentTypeConfirm = (contentTypes, selectionState) => {
    setContentTypeDialogOpen(false);
    setContentTypeSelectionState({ ...(selectionState || DEFAULT_CONTENT_TYPE_SELECTION) });

    if (contentTypes.length === 0) {
      setPendingContentTypes([]);
      return;
    }

    if (hasMergeableSelection(contentTypes)) {
      setPendingContentTypes(contentTypes);
      setMergeOptionsDialogOpen(true);
      return;
    }

    setPendingContentTypes([]);
    startDownload(contentTypes, DEFAULT_MERGE_SELECTION);
  };

  const handleMergeSlidesConfirm = (mergeOptions, selectedMergeMode) => {
    const contentTypes = pendingContentTypes;
    setMergeOptionsDialogOpen(false);
    setPendingContentTypes([]);
    setContentTypeSelectionState({ ...DEFAULT_CONTENT_TYPE_SELECTION });
    startDownload(contentTypes, mergeOptions, selectedMergeMode);
  };

  const handleMergeSlidesBack = () => {
    setMergeOptionsDialogOpen(false);
    setContentTypeDialogOpen(true);
  };

  const handleMergeSlidesClose = () => {
    setMergeOptionsDialogOpen(false);
    setPendingContentTypes([]);
    setContentTypeSelectionState({ ...DEFAULT_CONTENT_TYPE_SELECTION });
  };

  // Handle download dialog close
  const handleDownloadDialogClose = () => {
    if (!downloading) {
      setDownloadDialogOpen(false);
    }
  };

  return (
    <Box sx={{ 
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
      padding: '12px',
      height: '100%',
      overflow: 'hidden',
      '@media (max-height: 600px)': { gap: '8px', padding: '8px 0 0' },
      ...tallPopupSx({ padding: '12px 0' })
    }}>
      <CourseMaterialHeader />
      
      <CourseMaterialFilters onDownloadClick={handleDownloadClick} />
      
      <SelectionSummary />

      <CourseMaterialTable />

      <ContentTypeDialog
        open={contentTypeDialogOpen}
        onClose={() => setContentTypeDialogOpen(false)}
        onConfirm={handleContentTypeConfirm}
        initialSelection={contentTypeSelectionState}
      />

      <MergeSlidesDialog
        open={mergeOptionsDialogOpen}
        onClose={handleMergeSlidesClose}
        onBack={handleMergeSlidesBack}
        onConfirm={handleMergeSlidesConfirm}
        selectedContentTypes={pendingContentTypes}
        mergeMode={mergeMode}
      />

      <DownloadProgressDialog
        open={downloadDialogOpen || downloading || Boolean(downloadResult)}
        onClose={handleDownloadDialogClose}
      />
    </Box>
  );
};

export default CourseMaterial;
