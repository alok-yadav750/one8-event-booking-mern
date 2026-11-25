import { useCallback, useEffect, useRef, useState } from "react";

// Sets the browser tab title
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | One8 Events` : "One8 Event Booking Platform";
  }, [title]);
}

// Returns `value` only after it has stopped changing for `delay` ms (used by the search box)
export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

// Runs an async function and tracks { data, loading, error }. Call reload() to run it again.
// Old responses are ignored if the inputs change while a request is still running.
export function useFetch(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: "" }));
    fetcherRef.current()
      .then((data) => !cancelled && setState({ data, loading: false, error: "" }))
      .catch((err) => !cancelled && setState({ data: null, loading: false, error: err }));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
