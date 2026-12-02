import { useCallback, useEffect, useState } from "react";

/**
 * Per-module "pin" for the Top carousel, stored only in this browser (localStorage).
 * Nothing is sent to the backend.
 *
 * While a post is pinned the carousel stops auto-scrolling. Unpinning resumes it.
 * The pin stores the POST id of the pinned top, so it survives reloads.
 */
const storageKey = (moduleKey) => `wg:top-pin:${moduleKey}`;

const read = (moduleKey) => {
  if (!moduleKey) return null;
  try {
    return window.localStorage.getItem(storageKey(moduleKey)) || null;
  } catch {
    return null; // storage blocked (private mode, disabled cookies)
  }
};

const write = (moduleKey, value) => {
  try {
    if (value == null) window.localStorage.removeItem(storageKey(moduleKey));
    else window.localStorage.setItem(storageKey(moduleKey), String(value));
  } catch {
    /* storage unavailable: the pin still works for this session through state */
  }
};

export function useTopPin(moduleKey) {
  const [pinnedId, setPinnedId] = useState(() => read(moduleKey));

  // module changed (same component reused for another module)
  useEffect(() => {
    setPinnedId(read(moduleKey));
  }, [moduleKey]);

  // keep several tabs of the app in agreement
  useEffect(() => {
    if (!moduleKey) return undefined;
    const onStorage = (event) => {
      if (event.key === storageKey(moduleKey)) setPinnedId(event.newValue || null);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [moduleKey]);

  const pin = useCallback(
    (id) => {
      if (!moduleKey || id == null) return;
      write(moduleKey, id);
      setPinnedId(String(id));
    },
    [moduleKey]
  );

  const unpin = useCallback(() => {
    if (!moduleKey) return;
    write(moduleKey, null);
    setPinnedId(null);
  }, [moduleKey]);

  return { pinnedId, pin, unpin };
}

export default useTopPin;
