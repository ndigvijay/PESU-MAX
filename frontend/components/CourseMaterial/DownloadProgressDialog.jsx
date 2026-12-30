import React from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Box,
  Button,
  LinearProgress,
  Alert
} from "@mui/material";
import theme from "../../Themes/theme.jsx";
import { DEFAULT_MERGE_MODE } from "../../../src/helpers/mergeModes.js";
import { clearDownloadStatus } from "../../../src/services/downloadStatusService.js";
import { IS_EXTENSION_PAGE } from "../../../src/utils/extensionPage.js";
import { MATERIAL_DOWNLOAD_STATUS_KEY } from "../../../src/utils/storageKeys.js";
import { clearDownloadResult } from "../../redux/courseMaterialSlice.js";
import {
  dialogPaperSx,
  dialogTitleSx,
  primaryButtonSx,
  progressBarSx,
  successAlertSx,
  errorAlertSx
} from "../../styles/styles.js";

const dialogTitle = (downloading, downloadResult) => {
  if (downloading) return 'Downloading Materials...';
  return downloadResult?.success === false ? 'Download Failed' : 'Download Complete';
};

const DownloadProgressDialog = ({ open, onClose }) => {
  const dispatch = useDispatch();
  const { downloading, downloadProgress, downloadResult } = useSelector(
    (state) => state.courseMaterial
  );
  const mergedSources = downloadResult?.stats?.mergedSourceFilesByType || {};
  const downloaded = downloadResult?.stats?.downloadedFilesByType || {};
  const duplicates = downloadResult?.stats?.duplicateSourceFilesByType || {};
  const mergedEntries = Object.entries(downloadResult?.stats?.mergedSubjectsByType || {})
    .filter(([, count]) => count > 0);

  const handleClose = () => {
    if (!downloading) {
      dispatch(clearDownloadResult());
      clearDownloadStatus(MATERIAL_DOWNLOAD_STATUS_KEY);
      onClose();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: dialogPaperSx }}
    >
      <DialogTitle sx={dialogTitleSx}>
        {dialogTitle(downloading, downloadResult)}
      </DialogTitle>
      <DialogContent>
        {downloading && (
          <Box sx={{ width: '100%' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              {downloadProgress.status !== 'zipping' && (
                <Typography variant="body2" sx={{ color: theme.colors.textMuted, fontSize: '12px' }}>
                  {downloadProgress.status === 'merging'
                    ? `Merging ${downloadProgress.mergeContentType ? downloadProgress.mergeContentType.toLowerCase() : 'files'} ${downloadProgress.current} of ${downloadProgress.total}`
                    : downloadProgress.status === 'converting'
                      ? `Converting ${downloadProgress.convertedCount || 0} of ${downloadProgress.convertTotal || 0}`
                      : `Downloading ${downloadProgress.current} of ${downloadProgress.total}`}
                </Typography>
              )}
              <Typography variant="body2" sx={{ color: theme.colors.primary, fontSize: '12px', fontWeight: '500' }}>
                {downloadProgress.total > 0
                  ? `${Math.round((downloadProgress.current / downloadProgress.total) * 100)}%`
                  : '0%'}
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={downloadProgress.total > 0
                ? (downloadProgress.current / downloadProgress.total) * 100
                : 0}
              sx={progressBarSx}
            />
            <Typography
              variant="body2"
              sx={{
                mt: 1,
                color: downloadProgress.status === 'zipping' ? theme.colors.secondary : theme.colors.textSoft,
                fontSize: '11px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {downloadProgress.currentItem}
            </Typography>
            {(downloadProgress.status === 'merging' || downloadProgress.status === 'converting') && (
              <Typography
                variant="body2"
                sx={{
                  mt: 0.5,
                  color: theme.colors.secondary,
                  fontSize: '11px'
                }}
              >
                Converting PPT/PPTX and DOC/DOCX files to PDF might take some time, please wait.
              </Typography>
            )}
            {downloadProgress.textPdfCount > 0 && (
              <Typography
                variant="body2"
                sx={{
                  mt: 0.5,
                  color: theme.colors.secondary,
                  fontSize: '11px'
                }}
              >
                Text only topics found: {downloadProgress.textPdfCount}, saved as PDF
              </Typography>
            )}
            {IS_EXTENSION_PAGE && (
              <Typography variant="body2" sx={{ mt: 1, color: theme.colors.textMuted, fontSize: '11px' }}>
                You can close this popup. The download keeps going, and you can open it again to check on it.
              </Typography>
            )}
          </Box>
        )}

        {!downloading && downloadResult && (
          <Box>
            {downloadResult.success ? (
              <Alert severity="success" sx={successAlertSx}>
                Successfully downloaded {downloadResult.stats?.downloadedFiles ?? downloadResult.stats?.successful ?? 0} files!
                {mergedEntries.length > 0 && (
                  <Box sx={{ mt: 1 }}>
                    <Typography variant="body2" sx={{ fontSize: '11px', color: theme.colors.onSolid }}>
                      Created {downloadResult.stats?.totalMergedFiles || 0} {downloadResult.stats?.mergeMode || DEFAULT_MERGE_MODE} merged PDF{downloadResult.stats?.totalMergedFiles > 1 ? 's' : ''}.
                    </Typography>
                    <Box component="ul" sx={{ mt: 0.5, pl: 2, mb: 0, color: theme.colors.onSolid, fontSize: '11px' }}>
                      {mergedEntries.map(([contentType, count]) => (
                        <Box component="li" key={contentType} sx={{ mb: 0.25 }}>
                          <Typography variant="body2" sx={{ fontSize: '11px', color: theme.colors.onSolid }}>
                            {contentType}: {mergedSources[contentType] || 0} of {(downloaded[contentType] || 0) - (duplicates[contentType] || 0)} files merged into {count} PDF{count > 1 ? 's' : ''}
                            {duplicates[contentType] > 0 && ` (${duplicates[contentType]} repeated cop${duplicates[contentType] > 1 ? 'ies' : 'y'} skipped)`}
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                  </Box>
                )}
                {downloadResult.stats?.textPdfCount > 0 && (
                  <Box sx={{ mt: 1 }}>
                    <Typography variant="body2" sx={{ fontSize: '11px', color: theme.colors.onSolid }}>
                      {downloadResult.stats.textPdfCount} text only topic{downloadResult.stats.textPdfCount === 1 ? '' : 's'} saved as PDF
                    </Typography>
                    {downloadResult.stats.textHtmlFallbackCount > 0 && (
                      <Typography variant="body2" sx={{ fontSize: '11px', color: theme.colors.onSolid }}>
                        {downloadResult.stats.textHtmlFallbackCount} text only topic{downloadResult.stats.textHtmlFallbackCount === 1 ? '' : 's'} saved as HTML because PDF creation failed
                      </Typography>
                    )}
                  </Box>
                )}
                {downloadResult.stats?.failed > 0 && (
                  <Box sx={{ mt: 1 }}>
                    <Typography variant="body2" sx={{ fontSize: '11px', color: theme.colors.onSolid }}>
                      {downloadResult.stats.failed} file{downloadResult.stats.failed > 1 ? 's' : ''} had problems:
                    </Typography>
                    {downloadResult.stats.failedItems?.length > 0 && (
                      <Box
                        component="ul"
                        sx={{
                          mt: 0.5,
                          pl: 2,
                          mb: 0,
                          color: theme.colors.onSolid,
                          fontSize: '11px'
                        }}
                      >
                        {downloadResult.stats.failedItems.map((item, index) => (
                          <Box
                            component="li"
                            key={item.classId || `${item.subjectId || 'failed'}-${index}`}
                            sx={{ mb: 0.5 }}
                          >
                            <Typography variant="body2" sx={{ fontSize: '11px', color: theme.colors.onSolid }}>
                              {(item.subjectName && item.subjectName !== item.className)
                                ? `${item.subjectName} - ${item.className}`
                                : (item.className || 'Unknown class')}
                            </Typography>
                            {item.error && (
                              <Typography
                                variant="body2"
                                sx={{ fontSize: '10px', color: theme.colors.onSolidMuted }}
                              >
                                Reason: {item.error}
                              </Typography>
                            )}
                          </Box>
                        ))}
                      </Box>
                    )}
                  </Box>
                )}
              </Alert>
            ) : (
              <Alert severity="error" sx={errorAlertSx}>
                Download failed: {downloadResult.error}
              </Alert>
            )}
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ padding: '8px 24px 16px' }}>
        <Button
          variant="contained"
          onClick={handleClose}
          disabled={downloading}
          sx={primaryButtonSx}
        >
          {downloading ? 'Please wait...' : 'Close'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DownloadProgressDialog;
