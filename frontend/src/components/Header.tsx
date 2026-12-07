import {
  Activity,
  Bell,
  LogOut,
  Settings,
  RefreshCw,
} from "lucide-react";

import { NavLink } from "react-router-dom";
import { useEffect, useState } from "react";
import { getAlerts } from "../services/alert.service";
import socket from "../services/socket";
import { getCurrentUser, logout } from "../services/auth.service";
import { can } from "../services/permissions";

const tabs = [
  {
    name: "Overview",
    path: "/",
  },
  {
    name: "Devices",
    path: "/devices",
  },
  {
    name: "Alerts",
    path: "/alerts",
  },
  {
    name: "Incidents",
    path: "/incidents",
  },
  {
    name: "Metrics",
    path: "/metrics",
  },
    {
    name: "Audit Logs",
    path: "/audit-logs",
    adminOnly: true,
  },
];

function Header() {

  const user = getCurrentUser();

  const [activeAlertCount, setActiveAlertCount] = useState(0);

    useEffect(() => {
    async function loadAlertCount() {
      try {
        const alerts = await getAlerts();

        const activeAlerts = alerts.filter(
          (alert) => alert.status === "ACTIVE"
        );

        setActiveAlertCount(activeAlerts.length);

      } catch (error) {
        console.error("Failed to load alert count:", error);
      }
    }

    loadAlertCount();
  }, []);



  useEffect(() => {

    function handleNewAlert() {
      setActiveAlertCount((currentCount) => currentCount + 1);
    }

    socket.on("alert:created", handleNewAlert);

    return () => {
      socket.off("alert:created", handleNewAlert);
    };

  }, []);

  return (
    <header className="topbar">

      {/* Brand */}
      <div className="topbar-brand">
        <div className="brand-mark">
          <Activity size={18} />
        </div>

        <div className="brand-name">
          NOC
        </div>
      </div>


      {/* Navigation */}
      <nav className="top-navigation">

          {tabs
            .filter((tab) => !tab.adminOnly || can("auditLogs.read"))
            .map((tab) => (
          <NavLink
            key={tab.path}
            to={tab.path}
            end={tab.path === "/"}
            className={({ isActive }) =>
              `top-tab ${isActive ? "active" : ""}`
            }
          >
            {tab.name}

            {tab.name === "Alerts" && (
              <span className="tab-badge alert">
                {activeAlertCount}
              </span>
            )}

            {tab.name === "Incidents" && (
              <span className="tab-badge incident">
                3
              </span>
            )}
          </NavLink>
        ))}

      </nav>


      {/* Right side */}
      <div className="topbar-actions">

        {/* Last updated */}
        <div className="system-indicator">
          <span className="system-dot" />
          Updated just now
        </div>


        {/* Time range */}
        <select className="header-time-select">
          <option>Last 15 minutes</option>
          <option>Last hour</option>
          <option>Last 24 hours</option>
        </select>


        {/* Refresh */}
        <button className="header-refresh">
          <RefreshCw size={14} />
          Refresh
        </button>


        {/* Notifications */}
        <button className="topbar-icon">
          <Bell size={17} />

          <span className="notification-count">
            7
          </span>
        </button>


        {/* Settings */}
        <button className="topbar-icon">
          <Settings size={17} />
        </button>


        {/* User */}
        <div className="topbar-user">

          <div className="user-avatar">
            {user?.name.charAt(0).toUpperCase() ?? "?"}
          </div>

          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.2 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>
              {user?.name ?? "Unknown user"}
            </span>
            <span style={{ fontSize: 10, opacity: 0.75, textTransform: "capitalize" }}>
              {user?.role}
            </span>
          </div>

          <button
            className="topbar-icon"
            onClick={logout}
            title="Log out"
            aria-label="Log out"
          >
            <LogOut size={16} />
          </button>

        </div>

      </div>

    </header>
  );
}

export default Header;