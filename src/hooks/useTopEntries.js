import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { client } from "../configs/client";
import { adaptTopEntries } from "../utils/topEntries";

/**
 * The single place the app loads Top List data.
 *
 *   const { slides, loading } = useTopEntries(TOP_MODULES.VIDEO_MANIA);
 *
 * One endpoint for every module: GET /top/entries/:module -> up to 3 posts (full details),
 * adapted to the normal post shape (see utils/topEntries.js). An empty module returns [],
 * there is no fallback, so callers should simply hide the top section.
 *
 * @param {string}  moduleKey  one of TOP_MODULES
 * @param {object}  [options]
 * @param {boolean} [options.enabled=true]  set false to skip fetching (e.g. saved-items mode)
 * @param {any}     [options.reloadKey]     change it to force a refetch
 */
export function useTopEntries(moduleKey, { enabled = true, reloadKey } = {}) {
  const token = useSelector((state) => state.auth?.token);
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(Boolean(enabled));
  const [error, setError] = useState(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    if (!enabled || !moduleKey) {
      setSlides([]);
      setLoading(false);
      return;
    }
    const mine = ++seq.current;
    setLoading(true);
    try {
      const { data } = await client.get(`/top/entries/${moduleKey}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (mine !== seq.current) return; // a newer request superseded this one
      setSlides(adaptTopEntries(moduleKey, data?.entries));
      setError(null);
    } catch (err) {
      if (mine !== seq.current) return;
      setSlides([]);
      setError(err?.response?.data || err);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [enabled, moduleKey, token]);

  useEffect(() => {
    load();
    return () => {
      seq.current += 1; // ignore results that arrive after unmount / dependency change
    };
  }, [load, reloadKey]);

  return { slides, loading, error, reload: load };
}

export default useTopEntries;
