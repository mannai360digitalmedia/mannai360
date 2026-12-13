import { useState, useCallback } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import ErpSidebar from "./ErpSidebar";
import ErpTopbar from "./ErpTopbar";
import FormDrawer from "./FormDrawer";
export default function ErpLayout() {
  const [open, setOpen] = useState(false),
    location = useLocation(),
    reduce = useReducedMotion();
  const close = useCallback(() => setOpen(false), []);
  return (
    <div className="erp-shell">
      <Helmet>
        <title>Mannai360 ERP</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>
      <a className="skip-link" href="#erp-main">
        Skip to ERP content
      </a>
      <aside className="erp-sidebar">
        <ErpSidebar />
      </aside>
      {open && (
        <FormDrawer title="Workspace navigation" onClose={close}>
          <ErpSidebar onClose={close} />
        </FormDrawer>
      )}
      <div className="erp-main-wrap">
        <ErpTopbar onMenu={() => setOpen(true)} />
        <motion.main
          id="erp-main"
          key={location.pathname}
          className="erp-content"
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <Outlet />
        </motion.main>
        <footer className="erp-footer">
          Mannai360 ERP · Secure server workspace
        </footer>
      </div>
    </div>
  );
}
