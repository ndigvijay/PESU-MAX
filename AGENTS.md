# PESU-MAX engineering guide (Chrome)

PESU-MAX is a Manifest V3 Chrome extension that adds a React side panel and small page-level enhancements to PESU Academy. It keeps user data in browser storage and talks directly to permitted PESU and supporting services; it does not use an application server or external database.

The Firefox add-on lives in a separate repository, [PESU-MAX-firefox](https://github.com/ndigvijay/PESU-MAX-firefox), with its own copy of this source and its own `AGENTS.md`. See [Porting to Firefox](#porting-to-firefox).

## Architecture

Requests flow down through these layers, and results come back as message responses or `chrome.storage.onChanged` updates:

```text
React UI -> Redux action/thunk -> frontend service -> Chrome message/storage
         -> MV3 background worker -> helpers/API/parsers -> Chrome storage
```

- `src/content/` owns content-script entry points and DOM enhancements to PESU Academy pages. `contentScript.jsx` mounts React into `#pesu-max-root` and starts the page features.
- `frontend/` owns the React UI: pages, components, Redux state, design tokens, shared styles, and constants.
- `src/background/background.js` is the central MV3 message router. It owns privileged and long-running work such as network requests, downloads, library access, and data synchronization.
- `src/services/` holds two kinds of module. Frontend-facing wrappers around Chrome messages or storage (`courseMaterialService`, `pyqService`, `gpaService`, `attendanceService`, `facultyService`, `resourceNotificationService`, `academySession`) are safe to import from the UI. Background-only integrations (`libraryPyq`, `libraryPaperResolver`, `libraryRequestCache`, `pesuStaff`) must not be imported from `frontend/` or `src/content/`.
- `src/helpers/` contains pure-ish parsing, PESU API, download, batching, and conversion logic. Keep DOM rendering and React state out of helpers.
- `src/initalizers/` initializes and refreshes cached PESU data through alarms and cookie changes. Preserve the existing folder name unless a deliberate repository-wide rename is being made.
- `src/utils/` contains small Chrome API wrappers such as storage and cookie helpers, plus the shared storage keys.

Do not move privileged work into the content script merely for convenience. The content script runs in a PESU Academy page; the service worker is the boundary for extension-wide work and message handling.

### Page scripts

Three kinds of script run on PESU Academy pages:

- **Main content script** (`contentScript.jsx`): runs after the page loads and owns the React UI and most DOM features.
- **Early content scripts** (`documentStart.js` and `*Start.js`): run at `document_start` to apply the theme, dock, top bar, and side-menu state before first paint. Keep them small and free of React.
- **Page-context scripts** (`mainWorld.js`, built as `content/*Main.js`): injected through a `<script>` tag so they can reach PESU's own JavaScript, such as jQuery. They cannot use `chrome.*` and share the page with PESU's code. Pass state through DOM attributes or events, and never pass them credentials.

## UI and design system

- Use React functional components and hooks. The application is injected as a floating launcher plus a right-hand MUI `Drawer`, or opens in the toolbar popup when the user chooses that in Settings; navigation is Redux state (`sidebar.currentPage`), not URL routing.
- Use MUI components and icons for interface elements. Prefer MUI's `sx` prop for component-specific styling.
- Reuse color tokens from `frontend/Themes/theme.jsx` and repeated MUI style objects from `frontend/styles/styles.js`. The project uses a plain theme-token object, not MUI `ThemeProvider` or `createTheme`.
- Use token names by role (`primary`, `secondary`, `surface`, `text*`, `danger`, and so on), not by hue. In light mode they resolve to the established visual language: PESU orange for primary actions and dark blue for headings and secondary actions. In dark mode they follow the selected dark accent.
- Preserve compact type for the 400px side panel, rounded controls, and clear hover/disabled/focus states in both light and dark mode. Disabled text must stay visibly lighter than muted text.
- Keep feature pages composed from focused child components. Put components used only by one feature in a feature subfolder, such as `components/CourseMaterial/`.
- Surface loading, success, and failure states with MUI progress indicators, `Alert`, `Snackbar`, dialogs, and disabled actions as appropriate. Do not silently fail user-triggered operations.
- Give icon-only controls an `aria-label`; preserve semantic buttons and keyboard-accessible interaction where possible.

Direct DOM manipulation is acceptable only for PESU Academy elements that React does not own, such as the host side-menu reorder feature. Keep it isolated in `src/content/`, use unique `pesu-max-*` IDs/classes, avoid replacing host nodes, and expose a subscription when React needs to display DOM-controller state.

### Theming and dark mode

- The values in `theme.jsx` are CSS custom properties (`var(--pesu-max-ui-*)`) defined in `public/content/themeTokens.css`: light values on `:root`, dark values under `html[data-pesu-max-dark]`. Do not hard-code hex or `rgba()` colors in components.
- To add a color, add the token to both the `:root` and `html[data-pesu-max-dark]` blocks of `themeTokens.css` and expose it in `theme.jsx`. A token missing from the dark block silently keeps its light value.
- Tokens are `var()` strings, so do not derive colors from them in JavaScript (MUI `alpha()`/`lighten()`/`darken()` or hex-alpha suffixes such as `${color}20`). Add a tint or border token instead.
- Dark styles for PESU Academy pages belong in `public/content/themeDark.css`, scoped under `html[data-pesu-max-dark]`.
- Dark-mode overrides of MUI classes must not out-rank component `sx` styles. Wrap them in `:where()` (for example `html[data-pesu-max-dark] :where(.MuiTypography-root)`) so the component's own color still wins. Do not use `!important` in `sx` to work around an over-specific global rule; fix the global rule.
- Content-script DOM features (dock, menu reorder, material table) should take colors from the same tokens or their own `--pesu-max-*` variables defined in `themeTokens.css`, not literal colors.

## State and data

State lives in one of these places:

- **Redux Toolkit:** shared UI and feature state. Add a feature slice under `frontend/redux/` and register it in `store.jsx`. Use `createSlice`; use `createAsyncThunk` for request lifecycles and handle pending, fulfilled, rejected, loading, and error state explicitly.
- **Component state:** short-lived UI-only state such as dialog visibility, incomplete form values, drag interaction state, and temporary selections. Do not promote it to Redux unless more than one component needs it.
- **`chrome.storage.local`:** persistent cached PESU data, user preferences, and cross-context state. Treat storage reads/writes as asynchronous and subscribe to `chrome.storage.onChanged` when a visible UI must react to background updates.
- **PESU Academy page storage:** `localStorage` holds copies of a few display settings so early content scripts can read them synchronously. `chrome.storage.local` stays the source of truth; update both together. The page can read this storage, so never put credentials, tokens, or student data in it.

Keep derived values derived: use selectors or `useMemo` for calculations and filtered lists instead of duplicating them in state. When selection is hierarchical, preserve the existing subject -> unit -> class cascade and indeterminate-checkbox behavior.

Frontend service functions should wrap `chrome.runtime.sendMessage` in a Promise, handle `chrome.runtime.lastError`, and reject structured error responses. Background message handlers that respond asynchronously must return `true` from the listener. Use runtime ports for streamed progress such as bulk downloads, and clean up listeners when the component or operation ends.

## Data fetching and downloads

- Cache PESU data locally and use the initializer/alarm flow for refreshes. Maintain storage status keys so the UI can show background work.
- Keep network access within manifest host permissions. Add a host permission only with a corresponding, necessary integration.
- Parsing belongs in parser/helpers modules; UI components should consume normalized data rather than parse returned HTML.
- Use bounded concurrency helpers for bulk requests and downloads. Preserve progress reporting and partial-failure summaries.
- Downloads, ZIP generation, PDF merging, and document conversion belong in the existing helper/service layer, not in React components.
- Pass `data:` URLs to `chrome.downloads.download()` from the background, using `blobToDataUrl` in `src/helpers/blobEncoding.js` for blobs. `URL.createObjectURL` is not available in an MV3 service worker.

## Sensitive areas

Take extra care in these areas, and call out any change to them when summarizing your work:

- **Saved sign-in:** "Keep me signed in" stores the PESU Academy username and password in `chrome.storage.local`. They are Base64-encoded, which is not encryption. Go through `src/helpers/academyCredentials.js`, store them only while the setting is on, delete them when it is turned off, and send them only to `https://www.pesuacademy.com`.
- **Session data:** never log or expose credentials, cookies, CSRF tokens, or response bodies containing student data.
- **PES library (PYQs):** the library is served over plain HTTP and uses a library account bundled with the extension. Never send it a student's own credentials or data, and do not copy the account details into logs, docs, or other files.
- **iLovePDF:** Office files are uploaded to iLovePDF only when the user asks for merged PDF output. PDFs are merged locally. Do not upload anything else or trigger uploads in the background.
- **Privacy policy:** do not introduce telemetry, remote persistence, or new transmission of student data without an explicit product decision. Any change to what is collected, stored, or sent must update both `privacy-policy/index.md` and `privacy-policy/index.html`.

## Extension and build constraints

- Maintain Manifest V3 compatibility. The background entry is a service worker without a DOM; do not assume persistent in-memory state.
- `webpack.config.cjs` builds the background, the main content script, the early and page-context scripts, popup, and options. It intentionally disables code splitting and runtime chunks because the generated MV3 bundles must be independently loadable.
- A new page script needs its own Webpack entry. Declare early content scripts under `content_scripts` in the manifest, and page-context scripts under `web_accessible_resources`.
- The extension targets Chrome 88. Babel transpiles syntax only, so use Web APIs available in that version or provide a fallback. The target is set in `manifest.json`, `babel.config.cjs`, and `webpack.config.cjs`; keep them in sync.
- Static extension assets, including files in `public/content/`, must be copied through Webpack and declared in the manifest when Chrome requires it. Use `chrome.runtime.getURL()` for extension assets referenced from injected UI.
- The toolbar popup (`src/popup/`, `frontend/PopupApp.jsx`) is a second shell for the same UI. It shows `AppPanel`, which the sidebar also uses, when `toolbarPopupEnabled` is on; the page then hides its launcher and sidebar. The popup has no PESU Academy DOM and closes when it loses focus, so reach the page through `src/services/academyTab.js` and keep long-running work and its status in the background and `chrome.storage.local`. Options is still a scaffold.

## Conventions

- Use JavaScript/JSX and the repository's existing import style; there is no TypeScript, router, in-repo test framework, lint command, or formatter configuration.
- Prefer descriptive names, small focused functions, and straightforward control flow. Do not add comments that merely narrate the code or leave console logs in user-facing paths.
- Define shared storage keys in `src/utils/storageKeys.js` and use the `load`, `save`, and `remove` helpers in `src/utils/storage.js`. Renaming a key loses existing users' data unless it is migrated.
- Name message actions in camelCase, handle them in `background.js`, and respond with `{ data }` or `{ error }`.
- The release version lives in `manifest.json`, not `package.json`. Use plain dot-separated numbers with no extra whitespace. Add user-visible changes to `change_log.json`, which the Changelog page displays.
- Write commit messages as `type: summary`, for example `fix:`, `feat:`, `refactor:`, or `chore: bump version`.

## Porting to Firefox

Shared UI, parsing, and feature changes usually belong in both repositories. Compare the files first and port the specific change; do not overwrite whole files, because the two copies differ in places.

These need a Firefox version rather than a direct copy:

- `manifest.json`: Firefox uses Manifest V2 with a persistent background page.
- Babel and Webpack browser targets.
- Download code: Firefox blocks `data:` URLs in the downloads API and uses `blob:` URLs.
- Extension URLs in CSS: the `chrome-extension://` logo URL in `themeDark.css` does not work in Firefox.
- Browser-specific wording in the README and privacy policy.

## Verification

- Preserve unrelated working-tree changes. Check `git status` before editing.
- For UI/state changes, verify relevant empty, loading, error, and success states in both light and dark mode, including disabled and validation-error colors. For DOM integrations, also verify host-page reload and delayed-render behavior.
- Run `npm run build` and `git diff --check` for code changes, then load `dist/` as an unpacked extension to check behavior. The current build emits existing bundle-size warnings; treat new build errors or warnings caused by a change as failures to resolve.
