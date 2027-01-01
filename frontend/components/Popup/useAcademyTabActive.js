import { useEffect, useState } from "react";
import { getActiveTab, isAcademyTab, subscribeToActiveTab } from "../../../src/services/academyTab.js";

export default function useAcademyTabActive() {
  const [active, setActive] = useState(null);

  useEffect(() => {
    let stale = false;
    const check = () => {
      getActiveTab()
        .then((tab) => {
          if (!stale) setActive(isAcademyTab(tab));
        })
        .catch(() => {
          if (!stale) setActive(false);
        });
    };

    check();
    const unsubscribe = subscribeToActiveTab(check);
    return () => {
      stale = true;
      unsubscribe();
    };
  }, []);

  return active;
}
