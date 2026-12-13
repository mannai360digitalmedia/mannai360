import { createContext, useContext, useEffect, useState } from "react";
import { initAuth, currentUser, clearSession } from "../services/auth";
const Context = createContext();
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null),
    [ready, setReady] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    const refresh = () => {
      if (live) setUser(currentUser());
    };
    const expired = () => clearSession();
    window.addEventListener("mannai360:auth-change", refresh);
    window.addEventListener("mannai360:session-expired", expired);
    initAuth()
      .then(() => {
        if (live) setReady(true);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    const timer = setInterval(() => initAuth().catch(() => {}), 60000);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener("mannai360:auth-change", refresh);
      window.removeEventListener("mannai360:session-expired", expired);
    };
  }, []);
  if (error)
    return (
      <main className="container section">
        <h1>Unable to connect</h1>
        <p>{error}</p>
        <button className="button" onClick={() => location.reload()}>
          Try again
        </button>
      </main>
    );
  if (!ready)
    return (
      <main className="container skeleton" role="status">
        <p>Connecting to Mannai360…</p>
        <div />
        <div />
      </main>
    );
  return <Context.Provider value={{ user }}>{children}</Context.Provider>;
}
export const useAuth = () => useContext(Context);
