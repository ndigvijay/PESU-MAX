const INSTALLED_ATTR = "data-pesu-max-material-type-follow";
const ACTIVE_TAB_SELECTOR = "#courseMaterialContent li.active a[id^='contentType_']";
const TOPIC_LINK_SELECTOR =
  '.coursecontent-navigation-area a[onclick*="handleclasscoursecontentunit"]';

let navigationWrapper = null;

function activeMaterialType() {
  const tab = document.querySelector(ACTIVE_TAB_SELECTOR);
  if (!tab) return null;

  const materialType = tab.id.slice("contentType_".length);
  return /^\d+$/.test(materialType) ? materialType : null;
}

// Site hard-codes AV Summary for previous/next topics, so only override calls from those links.
function ensureNavigationWrapper() {
  const navigate = window.handleclasscoursecontentunit;
  if (typeof navigate !== "function" || navigate === navigationWrapper) return;

  const original = navigate;
  navigationWrapper = function (
    courseUnitId,
    subjectId,
    courseContentId,
    classNo,
    materialType,
    event
  ) {
    const target =
      event instanceof Event && event.target instanceof Element ? event.target : null;
    const selectedMaterialType =
      target && target.closest(TOPIC_LINK_SELECTOR) ? activeMaterialType() : null;
    return original.call(
      this,
      courseUnitId,
      subjectId,
      courseContentId,
      classNo,
      selectedMaterialType || materialType,
      event
    );
  };
  window.handleclasscoursecontentunit = navigationWrapper;
}

function install() {
  const root = document.documentElement;
  if (root.hasAttribute(INSTALLED_ATTR)) return;
  root.setAttribute(INSTALLED_ATTR, "");
  ensureNavigationWrapper();
  document.addEventListener("click", ensureNavigationWrapper, true);
}

install();
