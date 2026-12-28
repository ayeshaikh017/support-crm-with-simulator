import { useCallback, useEffect, useState } from "react";
import api from "../services/api";

// Loads data from the API. Old requests are cancelled, so a slow answer
// can never overwrite a newer one.
function useFetch(url, params) {
  const key = JSON.stringify([url, params ?? {}]);
  const [version, setVersion] = useState(0);
  const [state, setState] = useState({ key: null, data: null, error: "" });

  useEffect(() => {
    const controller = new AbortController();
    const [path, query] = JSON.parse(key);

    api
      .get(path, { params: query, signal: controller.signal })
      .then((response) => setState({ key, data: response.data, error: "" }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState((previous) => ({
          key,
          data: previous.key === key ? previous.data : null,
          error: error.response?.data?.message || "Could not load. Please try again.",
        }));
      });

    return () => controller.abort();
  }, [key, version]);

  const current = state.key === key;

  return {
    data: current ? state.data : null,
    error: current ? state.error : "",
    loading: !current,
    reload: useCallback(() => setVersion((value) => value + 1), []),
  };
}

export default useFetch;
