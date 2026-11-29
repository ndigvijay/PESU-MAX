import { handleAcademySession } from "./academySession.js";
import { load } from "../utils/storage.js";
import { getPESUDataPagination, getAllPESUDataNested } from "../helpers/getStorageData.js";
import { MATERIAL_DOWNLOAD_PORT, handleMaterialDownloadPort, handleNotificationDownload } from "../helpers/downloadController.js";
import { initializeDataSync, refreshAcademicData, setAcademySignedIn } from "../initalizers/initialDataSave.js";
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

  if (request.action === "academyPageState") {
    setAcademySignedIn(request.signedIn === true)
      .then(() => sendResponse({ data: true }))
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
    refreshAcademicData({ includeResources: true })
      .then(() => sendResponse({ data: true }))
      .catch((error) => sendResponse({ error: error.message }));

    return true;
  }

  if (request.action === "downloadResourceNotification") {
    handleNotificationDownload(request.notification, sendResponse);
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
    downloadLibraryPyq(request.paper || {})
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
    downloadLibraryPyqsZip({
      items: request.items,
      query: request.query
    })
      .then((data) => sendResponse({ data }))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }
});

// Initialize data sync with alarms
initializeDataSync();

// Course material downloads run over a port the page keeps busy (see downloadController).
chrome.runtime.onConnect.addListener((port) => {
  if (port.name === MATERIAL_DOWNLOAD_PORT) handleMaterialDownloadPort(port);
});
