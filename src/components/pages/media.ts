import { useCallback, useSyncExternalStore } from "react";

/** Whether the window is like this right now, for example "(min-width: 1000px)". */
export const useMedia = (query: string) =>
  useSyncExternalStore(
    useCallback(
      (change: () => void) => {
        const media = window.matchMedia(query);
        media.addEventListener("change", change);
        return () => media.removeEventListener("change", change);
      },
      [query],
    ),
    () => window.matchMedia(query).matches,
    () => true, // in the pages that are written out when the site is built: as on a large window
  );
