import { handleAcademySession } from "./academySession.js";
import { initNewFeatureBadge } from "./newFeatureBadge.js";
import { load } from "../utils/storage.js";
import { getPESUDataPagination, getAllPESUDataNested } from "../helpers/getStorageData.js";
import { handleBulkDownload, handleNotificationDownload } from "../helpers/downloadController.js";
import { initializeDataSync, refreshAcademicData } from "../initalizers/initialDataSave.js";
import { getSemestersData } from "../helpers/MiscControllers.js";
import { searchProfessors, getProfessorDetails } from "../services/pesuStaff.js";
import { getAttendance, getSemesterGpa } from "../helpers/pesuAPI.js";
import { parseAttendance, parseGpaData } from "../helpers/parser.js";
import {
  downloadLibraryPyq,
  downloadLibraryPyqsZip,
  getPyqCourseCatalog,
  loadMoreLibraryPyqs,
  openLibraryPyq,
  searchLibraryPyqs
} from "../services/libraryPyq.js";
import { keepWorkerAlive, settleInterruptedDownloads, trackDownload } from "../helpers/downloadStatus.js";
import { PYQ_DOWNLOAD_STATUS_KEY } from "../utils/storageKeys.js";

async function handlePyqsZipDownload({ items, query, trackStatus }) {
  const tracker = trackStatus ? await trackDownload(PYQ_DOWNLOAD_STATUS_KEY) : null;
  try {
    const data = await downloadLibraryPyqsZip({ items, query });
    await tracker?.finish({ success: true, data });
    return data;
  } catch (error) {
    await tracker?.finish({ success: false, error: error.message });
    throw error;
  }
}

// get from storage and send to frontend
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (
    request.action === "probeAcademySession" ||
    request.action === "readAcademySessionToken" ||
    request.action === "restoreAcademySession" ||
    request.action === "rememberAcademyCredentials"
  ) {
    handleAcademySession(request.action, request)
      .then((data) => sendResponse({ data }))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }

  if (request.action === "getPESUData") {
    load("pesuData").then((data) => {
      sendResponse({
        data: data
      });
    }).catch((error) => {
      sendResponse({
        error: error.message
      });
    });
    return true; 
  }

  if (request.action === "getPESUDataPagination") {
    getPESUDataPagination(request)
      .then((result) => {
        sendResponse({ data: result });
      })
      .catch((error) => {
        sendResponse({ error: error.message });
      });

    return true;
  }

  if (request.action === "getAllPESUData") {
    getAllPESUDataNested()
      .then((result) => {
        sendResponse({ data: result });
      })
      .catch((error) => {
        sendResponse({ error: error.message });
      });

    return true;
  }

  if (request.action === "refetchPESUData") {
    keepWorkerAlive(() => refreshAcademicData({ includeResources: true }))
      .then(() => sendResponse({ data: true }))
      .catch((error) => sendResponse({ error: error.message }));

    return true;
  }

  if (request.action === "downloadSelectedMaterials") {
    // 2=slides, 3=notes, 5=assignments, 6=qb, 7=qa
    // If not provided, defaults to slides only [2]
    keepWorkerAlive(() => handleBulkDownload(
      request.selectedItems,
      request.contentTypes,
      request.mergeOptions,
      request.mergeSlides,
      request.mergeMode,
      request.trackStatus,
      sender,
      sendResponse
    )).catch((error) => sendResponse({ error: error.message }));
    return true;
  }

  if (request.action === "downloadResourceNotification") {
    keepWorkerAlive(() => handleNotificationDownload(request.notification, sendResponse));
    return true;
  }

  if (request.action === "getSemestersData") {
    getSemestersData()
      .then((data) => {
        sendResponse({ data: data });
      })
      .catch((error) => {
        sendResponse({ error: error.message });
      });
    return true;
  }

  if (request.action === "searchProfessors") {
    searchProfessors(request.searchQuery)
      .then((professors) => {
        sendResponse({ data: professors });
      })
      .catch((error) => {
        sendResponse({ error: error.message });
      });
    return true;
  }

  if (request.action === "getProfessorDetails") {
    getProfessorDetails(request.professorId)
      .then((data) => {
        sendResponse({ data: data });
      })
      .catch((error) => {
        sendResponse({ error: error.message });
      });
    return true;
  }

  if (request.action === "getAttendance") {
    getAttendance(request.semesterId)
      .then((html) => parseAttendance(html))
      .then((data) => sendResponse({ data }))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }

  if (request.action === "getGpaForSemester") {
    getSemesterGpa(request.semesterId)
      .then((html) => parseGpaData(html))
      .then((data) => sendResponse({ data }))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }

  if (request.action === "getPYQCourseCatalog") {
    getPyqCourseCatalog()
      .then((data) => sendResponse({ data }))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }

  if (request.action === "searchLibraryPyqs") {
    searchLibraryPyqs({
      query: request.query,
      year: request.year,
      subjectName: request.subjectName
    })
      .then((data) => sendResponse({ data }))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }

  if (request.action === "loadMoreLibraryPyqs") {
    loadMoreLibraryPyqs({
      query: request.query,
      year: request.year,
      subjectName: request.subjectName,
      cursor: request.cursor
    })
      .then((data) => sendResponse({ data }))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }

  if (request.action === "downloadLibraryPyq") {
    keepWorkerAlive(() => downloadLibraryPyq(request.paper || {}))
      .then((data) => sendResponse({ data }))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }

  if (request.action === "openLibraryPyq") {
    openLibraryPyq(request.paper || {})
      .then((data) => sendResponse({ data }))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }

  if (request.action === "downloadLibraryPyqsZip") {
    keepWorkerAlive(() => handlePyqsZipDownload(request))
      .then((data) => sendResponse({ data }))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }
});

settleInterruptedDownloads();
initNewFeatureBadge();

// Initialize data sync with alarms
initializeDataSync();
