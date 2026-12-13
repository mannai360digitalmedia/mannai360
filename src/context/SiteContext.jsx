import { createContext, useContext, useEffect, useState } from "react";
import { readData } from "../services/store";
import { useAuth } from "./AuthContext";
const SiteContext = createContext();
export function SiteProvider({ children }) {
  const { user } = useAuth();
  const scope = `${user?.id || "public"}:${user?.role || "guest"}`;
  const [loadedScope, setLoadedScope] = useState(null);
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [toast, setToast] = useState("");
  useEffect(() => {
    let live = true;
    setData(null);
    setError("");
    const refresh = () =>
      readData()
        .then((value) => {
          if (live) {
            setData(value);
            setLoadedScope(scope);
            setError("");
          }
        })
        .catch((e) => {
          if (live) setError(e.message);
        });
    refresh();
    window.addEventListener("mannai360:change", refresh);
    return () => {
      live = false;
      window.removeEventListener("mannai360:change", refresh);
    };
  }, [scope]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  if (error)
    return (
      <main className="container section">
        <h1>Content could not be loaded.</h1>
        <p>{error}</p>
        <button className="button" onClick={() => location.reload()}>
          Try again
        </button>
      </main>
    );
  if (!data || loadedScope !== scope)
    return (
      <main className="container skeleton" role="status">
        <p>Loading website…</p>
        <div />
        <div />
      </main>
    );
  return (
    <SiteContext.Provider value={{ data, notify: setToast }}>
      {children}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </SiteContext.Provider>
  );
}
export const useSite = () => useContext(SiteContext);
