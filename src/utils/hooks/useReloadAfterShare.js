import { useEffect } from "react";

/** Refetch module lists after sharing from PostDetail (or another page without setReload). */
export function useReloadAfterShare(setReload) {
  useEffect(() => {
    try {
      if (sessionStorage.getItem("wg_needs_reload") === "1") {
        sessionStorage.removeItem("wg_needs_reload");
        setReload((r) => !r);
      }
    } catch {
      /* ignore */
    }
  }, [setReload]);
}

export default useReloadAfterShare;
