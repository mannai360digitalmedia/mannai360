import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { MotionConfig } from "framer-motion";
import { AuthProvider } from "./context/AuthContext";
import { SiteProvider } from "./context/SiteContext";
import Layout from "./components/Layout";
import { Skeleton } from "./components/UI";
import "./styles.css";
const Home = lazy(() => import("./pages/Home"));
const Public = lazy(() => import("./pages/Public"));
const Erp = lazy(() => import("./erp/routes/ErpRoutes"));
const Admin = lazy(() => import("./pages/Admin"));
class ErrorBoundary extends React.Component {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <main className="container section">
        <h1>We couldn’t load this page.</h1>
        <p>
          Refresh to try again. If the issue persists, contact your
          administrator.
        </p>
        <button onClick={() => location.reload()}>Refresh</button>
      </main>
    ) : (
      this.props.children
    );
  }
}
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <HelmetProvider>
        <MotionConfig reducedMotion="user">
          <AuthProvider>
            <SiteProvider>
              <BrowserRouter>
                <Suspense fallback={<Skeleton />}>
                  <Routes>
                    <Route element={<Layout />}>
                      <Route index element={<Home />} />
                      {[
                        "about",
                        "services",
                        "services/:id",
                        "clients",
                        "projects",
                        "contact",
                        "privacy",
                        "terms",
                        "*",
                      ].map((path) => (
                        <Route key={path} path={path} element={<Public />} />
                      ))}
                    </Route>
                    <Route path="/admin/erp/*" element={<Erp />} />
                    <Route path="/admin/*" element={<Admin />} />
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </SiteProvider>
          </AuthProvider>
        </MotionConfig>
      </HelmetProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);
