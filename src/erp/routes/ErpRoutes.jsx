import { lazy, Suspense, useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { authenticated } from "../../services/auth";
import { ErpProvider, useErp } from "../context/ErpAuthContext";
import ErpLayout from "../components/ErpLayout";
import EmptyState from "../components/EmptyState";
import "../erp.css";
const Monthly = lazy(() => import("../pages/schedule/Monthly"));
const Shoots = lazy(() => import("../pages/schedule/Shoots"));
const Dashboard = lazy(() => import("../pages/overview/Dashboard"));
const Employees = lazy(() => import("../pages/people/Employees"));
const Attendance = lazy(() => import("../pages/people/Attendance"));
const Timesheets = lazy(() => import("../pages/people/Timesheets"));
const Leave = lazy(() => import("../pages/people/Leave"));
const Payroll = lazy(() => import("../pages/people/Payroll"));
const Salary = lazy(() => import("../pages/people/Salary"));
const Advances = lazy(() => import("../pages/people/Advances"));
const ReportsPnL = lazy(() => import("../pages/overview/ReportsPnL"));
const ProductsApps = lazy(() => import("../pages/work/ProductsApps"));
const Tasks = lazy(() => import("../pages/work/Tasks"));
const LeadsFollowUps = lazy(() => import("../pages/crm/LeadsFollowUps"));
const OnboardClients = lazy(() => import("../pages/sales/OnboardClients"));
const Clients = lazy(() => import("../pages/sales/Clients"));
const Quotations = lazy(() => import("../pages/sales/Quotations"));
const Invoices = lazy(() => import("../pages/sales/Invoices"));
const RecurringBilling = lazy(() => import("../pages/sales/RecurringBilling"));
const Expenses = lazy(() => import("../pages/sales/Expenses"));
const GstReport = lazy(() => import("../pages/sales/GstReport"));
const CompanySettings = lazy(() => import("../pages/system/CompanySettings"));
const TeamRoles = lazy(() => import("../pages/system/TeamRoles"));
const AuditLog = lazy(() => import("../pages/system/AuditLog"));
export function Guard({ module, children }) {
  const { can } = useErp();
  return can(module) ? (
    children
  ) : (
    <EmptyState
      title="Access restricted"
      description="Your current role does not have access to this module. Contact your administrator."
    />
  );
}
export default function ErpRoutes() {
  const [signedIn, setSignedIn] = useState(authenticated);
  useEffect(() => {
    const check = () => setSignedIn(authenticated());
    const timer = setInterval(check, 5000);
    window.addEventListener("mannai360:auth-change", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("mannai360:auth-change", check);
    };
  }, []);
  if (!signedIn) return <Navigate to="/admin/login" replace />;
  return (
    <ErpProvider>
      <Suspense
        fallback={
          <div className="erp-loading" role="status">
            Loading workspace…
            <div />
            <div />
            <div />
          </div>
        }
      >
        <Routes>
          <Route element={<ErpLayout />}>
            <Route
              path="monthly"
              element={
                <Guard module="monthly">
                  <Monthly />
                </Guard>
              }
            />
            <Route
              path="shoots"
              element={
                <Guard module="shoots">
                  <Shoots />
                </Guard>
              }
            />
            <Route
              index
              element={
                <Guard module="dashboard">
                  <Dashboard />
                </Guard>
              }
            />
            <Route
              path="employees"
              element={
                <Guard module="employees">
                  <Employees />
                </Guard>
              }
            />
            <Route
              path="attendance"
              element={
                <Guard module="attendance">
                  <Attendance />
                </Guard>
              }
            />
            <Route
              path="timesheets"
              element={
                <Guard module="timesheets">
                  <Timesheets />
                </Guard>
              }
            />
            <Route
              path="leave"
              element={
                <Guard module="leave">
                  <Leave />
                </Guard>
              }
            />
            <Route
              path="payroll"
              element={
                <Guard module="payroll">
                  <Payroll />
                </Guard>
              }
            />
            <Route
              path="salary"
              element={
                <Guard module="salary">
                  <Salary />
                </Guard>
              }
            />
            <Route
              path="advances"
              element={
                <Guard module="advances">
                  <Advances />
                </Guard>
              }
            />
            <Route
              path="reports"
              element={
                <Guard module="reports">
                  <ReportsPnL />
                </Guard>
              }
            />
            <Route
              path="products"
              element={
                <Guard module="products">
                  <ProductsApps />
                </Guard>
              }
            />
            <Route
              path="tasks"
              element={
                <Guard module="tasks">
                  <Tasks />
                </Guard>
              }
            />
            <Route
              path="leads"
              element={
                <Guard module="leads">
                  <LeadsFollowUps />
                </Guard>
              }
            />
            <Route
              path="onboarding"
              element={
                <Guard module="onboarding">
                  <OnboardClients />
                </Guard>
              }
            />
            <Route
              path="clients"
              element={
                <Guard module="clients">
                  <Clients />
                </Guard>
              }
            />
            <Route
              path="quotations"
              element={
                <Guard module="quotations">
                  <Quotations />
                </Guard>
              }
            />
            <Route
              path="invoices"
              element={
                <Guard module="invoices">
                  <Invoices />
                </Guard>
              }
            />
            <Route
              path="recurring"
              element={
                <Guard module="recurring">
                  <RecurringBilling />
                </Guard>
              }
            />
            <Route
              path="expenses"
              element={
                <Guard module="expenses">
                  <Expenses />
                </Guard>
              }
            />
            <Route
              path="gst"
              element={
                <Guard module="gst">
                  <GstReport />
                </Guard>
              }
            />
            <Route
              path="settings"
              element={
                <Guard module="settings">
                  <CompanySettings />
                </Guard>
              }
            />
            <Route
              path="users"
              element={
                <Guard module="users">
                  <TeamRoles />
                </Guard>
              }
            />
            <Route
              path="audit"
              element={
                <Guard module="audit">
                  <AuditLog />
                </Guard>
              }
            />
            <Route
              path="*"
              element={
                <EmptyState
                  title="Page not found"
                  description="Choose a module from the workspace navigation."
                />
              }
            />
          </Route>
        </Routes>
      </Suspense>
    </ErpProvider>
  );
}
