import { createContext, useContext, useEffect, useState } from "react";
import { bootstrap } from "../services/erpApi";
import { canAccess } from "./permissions";
const Context = createContext();
export function ErpProvider({ children }) {
  const [state, setState] = useState(null),
    [error, setError] = useState(""),
    [toast, setToast] = useState("");
  const refresh = async () => {
    const value = await bootstrap();
    setState(value);
    return value;
  };
  useEffect(() => {
    let live = true;
    bootstrap()
      .then((value) => {
        if (live) setState(value);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  const run = async (fn, message = "Changes saved") => {
    try {
      const result = await fn();
      await refresh();
      setToast(message);
      return result;
    } catch (e) {
      setToast(e.message);
      if (e.status === 409) await refresh().catch(() => {});
      throw e;
    }
  };
  if (error)
    return (
      <div className="container section">
        <h1>Unable to load ERP</h1>
        <p>{error}</p>
        <button className="button" onClick={() => location.reload()}>
          Retry
        </button>
      </div>
    );
  if (!state)
    return (
      <div className="erp-loading" role="status">
        Loading workspace…
        <div />
        <div />
        <div />
      </div>
    );
  return (
    <Context.Provider
      value={{
        ...state,
        can: (module, action = "view") =>
          canAccess(state, state.user, module, action),
        notify: setToast,
        run,
      }}
    >
      {children}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </Context.Provider>
  );
}
export const useErp = () => useContext(Context);
