import { createBrowserRouter, Navigate } from "react-router-dom";
import RequireAuth from "../components/RequireAuth";
import AlertsPage from "../pages/AlertsPage";
import AuditLogsPage from "../pages/AuditLogsPage";
import DashboardPage from "../pages/DashboardPage";
import DevicesPage from "../pages/DevicesPage";
import IncidentsPage from "../pages/IncidentsPage";
import LoginPage from "../pages/LoginPage";
import MetricsPage from "../pages/MetricsPage";

export const router = createBrowserRouter([
    {
        path: "/login",
        element: <LoginPage/>
    },
    {
        path: "/",
        element: <RequireAuth><DashboardPage/></RequireAuth>
    },
    {
        path: "/alerts",
        element: <RequireAuth><AlertsPage/></RequireAuth>
    },
    {
        path: "/audit-logs",
        element: <RequireAuth permission="auditLogs.read"><AuditLogsPage/></RequireAuth>
    },
    {
        path: "/devices",
        element: <RequireAuth ><DevicesPage/></RequireAuth>
    },
    {
        path: "/incidents",
        element: <RequireAuth><IncidentsPage/></RequireAuth>
    },
    {
        path: "/metrics",
        element: <RequireAuth><MetricsPage/></RequireAuth>
    },
    {
        path: "*",
        element: <Navigate to="/" replace/>
    }
])