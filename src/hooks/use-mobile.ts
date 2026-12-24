import { useSyncExternalStore } from "react";

// docs/DESIGN.md: below ~640px (the web demo on phones) the sidebar becomes a Sheet.
const MOBILE_BREAKPOINT = 640;
// Below 800px the Gloss Rail sidebar would leave too little room for the text.
const NARROW_BREAKPOINT = 800;

function mediaQueryHook(maxWidth: number) {
  const query = window.matchMedia(`(max-width: ${maxWidth}px)`);
  const subscribe = (onChange: () => void) => {
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  };
  return () => useSyncExternalStore(subscribe, () => query.matches);
}

/** The Classic layout's sidebar is a sheet. */
export const useIsMobile = mediaQueryHook(MOBILE_BREAKPOINT - 1);

/** The Gloss Rail layout's sidebar is a sheet. */
export const useIsNarrow = mediaQueryHook(NARROW_BREAKPOINT - 1);
