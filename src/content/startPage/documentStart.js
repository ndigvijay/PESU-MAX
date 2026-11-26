import { getStartPage, isKnownPage, START_PAGE_ATTR, START_PAGE_HOME } from "./startPage.js";

// The page-world half (startPageMain.js) is registered in the manifest with
// "world": "MAIN", so it runs before Academy's scripts. This half only passes
// the stored setting across, since the page world cannot read extension storage.

getStartPage()
  .then((value) => {
    document.documentElement.setAttribute(
      START_PAGE_ATTR,
      isKnownPage(value) ? value : START_PAGE_HOME
    );
  })
  .catch(() => {
    document.documentElement.setAttribute(START_PAGE_ATTR, START_PAGE_HOME);
  });
