import { fetchAllPesuData } from "../../src/services/courseMaterialService.js";
import { load, save } from "../../src/utils/storage.js";
import {
  MATERIAL_DOWNLOAD_STATUS_KEY,
  POPUP_SESSION_KEY,
  PYQ_DOWNLOAD_STATUS_KEY,
} from "../../src/utils/storageKeys.js";
import { restoreMaterialSession } from "./courseMaterialSlice.js";
import { restorePyqSession } from "./pyqSlice.js";
import { setCurrentPage } from "./sidebarSlice.js";

const MATERIAL_FIELDS = [
  "search",
  "semester",
  "semesterChosen",
  "page",
  "rowsPerPage",
  "selectedSubjects",
  "selectedUnits",
  "selectedClasses",
];
const PYQ_FIELDS = [
  "currentStep",
  "selectedSemester",
  "selectedCourse",
  "courseSearch",
  "searchQuery",
  "selectedYear",
];

const pick = (source, fields) =>
  Object.fromEntries(
    fields.filter((field) => source?.[field] !== undefined).map((field) => [field, source[field]])
  );

const selectedIds = (selection) => Object.keys(selection || {}).filter((id) => selection[id]);

const keepKnown = (selection, knownIds) =>
  Object.fromEntries(selectedIds(selection).filter((id) => knownIds.has(id)).map((id) => [id, true]));

async function dropMissingSelections(material) {
  const { selectedSubjects, selectedUnits, selectedClasses } = material;
  const hasSelection = [selectedSubjects, selectedUnits, selectedClasses].some(
    (selection) => selectedIds(selection).length > 0
  );
  if (!hasSelection) return material;

  const subjects = await fetchAllPesuData().catch(() => []);
  const units = subjects.flatMap((subject) => subject.units || []);
  const classParents = new Map(
    subjects.flatMap((subject) =>
      (subject.units || []).flatMap((unit) =>
        (unit.classes || []).map((cls) => [String(cls.id), { subjectId: subject.id, unitId: unit.id }])
      )
    )
  );
  const idSet = (items) => new Set(items.map((item) => String(item.id)));

  return {
    ...material,
    selectedSubjects: keepKnown(selectedSubjects, idSet(subjects)),
    selectedUnits: keepKnown(selectedUnits, idSet(units)),
    selectedClasses: Object.fromEntries(
      selectedIds(selectedClasses)
        .filter((id) => classParents.has(id))
        .map((id) => [id, classParents.get(id)])
    ),
  };
}

export async function restorePopupSession({ dispatch }) {
  const [session, materialStatus, pyqStatus] = await Promise.all([
    load(POPUP_SESSION_KEY),
    load(MATERIAL_DOWNLOAD_STATUS_KEY),
    load(PYQ_DOWNLOAD_STATUS_KEY),
  ]);

  if (session) {
    dispatch(restoreMaterialSession(await dropMissingSelections(pick(session.material, MATERIAL_FIELDS))));
    dispatch(restorePyqSession(pick(session.pyq, PYQ_FIELDS)));
    dispatch(setCurrentPage(session.page || "home"));
  }

  if (materialStatus) dispatch(setCurrentPage("courseMaterial"));
  else if (pyqStatus) dispatch(setCurrentPage("pyq"));
}

export function persistPopupSession(store) {
  const snapshot = () => {
    const state = store.getState();
    return {
      page: state.sidebar.currentPage,
      material: pick(state.courseMaterial, MATERIAL_FIELDS),
      pyq: pick(state.pyq, PYQ_FIELDS),
    };
  };

  let saved = JSON.stringify(snapshot());
  return store.subscribe(() => {
    const session = snapshot();
    const next = JSON.stringify(session);
    if (next === saved) return;
    saved = next;
    save(POPUP_SESSION_KEY, session).catch(() => {});
  });
}
