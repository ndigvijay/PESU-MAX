import { load, save } from "../../utils/storage.js";
import { MATERIAL_FILTER_KEY } from "../../utils/storageKeys.js";
import { materialTables } from "../academyPage.js";
import { tokenizeQuery } from "../../helpers/materialSearch.js";

// On a unit's topic table, hides the topics that don't match the last search
// made in the Course Material page. A banner says what is filtered and lets
// the user switch the filter off.

const BANNER_ID = "pesu-max-material-filter-banner";
const HIDDEN_ATTR = "data-pesu-max-filtered-out";
const STYLE_ID = "pesu-max-material-filter-style";

const CSS = `
  tr[${HIDDEN_ATTR}] { display: none !important; }
  #${BANNER_ID} {
    display: flex; align-items: center; gap: 12px;
    margin: 8px 0; padding: 8px 12px; font-size: 13px;
    border: 1px solid rgba(128, 128, 128, 0.4); border-radius: 6px;
    background: rgba(128, 128, 128, 0.12);
  }
  #${BANNER_ID} button {
    margin-left: auto; cursor: pointer; font: inherit;
    padding: 2px 10px; border-radius: 4px;
    border: 1px solid rgba(128, 128, 128, 0.6);
    background: transparent; color: inherit;
  }
`;

let query = "";

function injectStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.appendChild(style);
}

function titleOf(row) {
  const cell = row.querySelector('td[data-pesu-max-column="class"]') || row.cells[0];
  return cell ? cell.textContent.toLowerCase() : "";
}

function clearFilter() {
  save(MATERIAL_FILTER_KEY, "");
}

function showBanner(table, text) {
  let banner = document.getElementById(BANNER_ID);

  if (!banner) {
    banner = document.createElement("div");
    banner.id = BANNER_ID;
    banner.appendChild(document.createElement("span"));
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Show all";
    button.addEventListener("click", clearFilter);
    banner.appendChild(button);
  }

  const label = banner.firstChild;
  if (label.textContent !== text) label.textContent = text;

  // Only touch the DOM when the banner is not already right above the table.
  if (banner.nextElementSibling !== table) table.parentElement.insertBefore(banner, table);
}

function removeBanner() {
  const banner = document.getElementById(BANNER_ID);
  if (banner) banner.remove();
}

function setHidden(row, hidden) {
  if (hidden === row.hasAttribute(HIDDEN_ATTR)) return;
  if (hidden) row.setAttribute(HIDDEN_ATTR, "");
  else row.removeAttribute(HIDDEN_ATTR);
}

function apply() {
  const tokens = tokenizeQuery(query);
  const tables = materialTables();

  if (tables.length === 0) {
    removeBanner();
    return;
  }

  tables.forEach((table, index) => {
    const rows = [...table.tBodies].flatMap((body) => [...body.rows]);
    const matches = rows.map((row) => tokens.length > 0 && tokens.every((t) => titleOf(row).includes(t)));
    const anyMatch = matches.some(Boolean);

    // Nothing here matches: show everything rather than an empty table.
    rows.forEach((row, i) => setHidden(row, tokens.length > 0 && anyMatch && !matches[i]));

    if (index !== 0) return;
    if (tokens.length === 0) removeBanner();
    else if (anyMatch) showBanner(table, `Showing ${matches.filter(Boolean).length} of ${rows.length} topics matching "${query}"`);
    else showBanner(table, `No topic in this unit matches "${query}". Showing all.`);
  });
}

export async function initMaterialFilter() {
  injectStyle();
  query = ((await load(MATERIAL_FILTER_KEY)) || "").trim();
  apply();

  let scheduled = false;
  new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      apply();
    });
  }).observe(document.body, { childList: true, subtree: true });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes[MATERIAL_FILTER_KEY]) return;
    query = (changes[MATERIAL_FILTER_KEY].newValue || "").trim();
    apply();
  });
}
