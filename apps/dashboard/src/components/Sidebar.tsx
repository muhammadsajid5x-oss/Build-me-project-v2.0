import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";
import { useTheme } from "../services/themeContext";
import { isDashboardFeatureEnabled } from "../config/dashboardFeatures";

const navItems = [
  {
    to: "/",
    label: "Dashboard",
    icon: "grid",
    feature: "overview",
  },
  {
    to: "/users",
    label: "Users",
    icon: "users",
    feature: "users",
  },
  {
    to: "/leads",
    label: "Leads",
    icon: "leads",
    feature: "leads",
  },
  {
    to: "/bookings",
    label: "Bookings",
    icon: "calendar",
    feature: "bookings",
  },
  {
    to: "/quick-wins",
    label: "Get Quick Wins",
    icon: "quick-wins",
    feature: "quickWins",
  },
  {
    to: "/talk-to-us",
    label: "Talk To Us",
    icon: "message",
    feature: "talkToUs",
  },
  {
    to: "/feedback",
    label: "Feedback",
    icon: "feedback",
    feature: "feedback",
  },
  {
    to: "/analytics",
    label: "Analytics",
    icon: "chart",
    feature: "analytics",
  },
  {
    to: "/invoices",
    label: "Invoices",
    icon: "invoice",
    feature: "invoices",
  },
] as const;

function NavIcon({ name }: { readonly name: string }) {
  switch (name) {
    case "grid":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M3 3h6v6H3V3zm8 0h6v6h-6V3zM3 11h6v6H3v-6zm8 0h6v6h-6v-6z" />
        </svg>
      );

    case "chart":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M3 17V7h3v10H3zm5.5 0V3h3v14h-3zM14 17v-7h3v7h-3z" />
        </svg>
      );

    case "quick-wins":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M11.4 2.2 4.1 10a1 1 0 0 0 .7 1.7h4.1l-.5 5.8a.5.5 0 0 0 .9.3l6.6-8.5a1 1 0 0 0-.8-1.6h-3.7l.8-4.8a.6.6 0 0 0-.8-.7z" />
        </svg>
      );

    case "feedback":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M3 4.5A2.5 2.5 0 0 1 5.5 2h9A2.5 2.5 0 0 1 17 4.5v6a2.5 2.5 0 0 1-2.5 2.5H9l-4.5 4v-4.7A2.5 2.5 0 0 1 3 10.5v-6z" />
          <path d="M6 6h8v1.5H6V6zm0 3h5v1.5H6V9z" />
        </svg>
      );

    case "message":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M3 4.5A2.5 2.5 0 0 1 5.5 2h9A2.5 2.5 0 0 1 17 4.5v6a2.5 2.5 0 0 1-2.5 2.5H9l-4.5 4v-4.7A2.5 2.5 0 0 1 3 10.5v-6z" />
          <path d="M6 6h8v1.5H6V6zm0 3h5v1.5H6V9z" />
        </svg>
      );

    case "users":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M7.5 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm5-1a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM2 17a5.5 5.5 0 0 1 11 0H2Zm10.5-4.5A5 5 0 0 1 17 17h-3.2a6.8 6.8 0 0 0-1.3-4.5Z" />
        </svg>
      );

    case "leads":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M10 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm-7 15a7 7 0 0 1 14 0H3zm13-8a3 3 0 1 1-1.5 5.6A8.5 8.5 0 0 1 17.5 17H19a1 1 0 0 0-4-1.3z" />
        </svg>
      );

    case "calendar":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M5 2h2v2h6V2h2v2h2v14H3V4h2V2zm0 6v8h10V8H5z" />
        </svg>
      );

    case "invoice":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M5 2h10v16l-2-1-2 1-2-1-2 1-2-1-2 1V2h2zm2 4v2h6V6H7zm0 4v2h6v-2H7zm0 4v2h4v-2H7z" />
        </svg>
      );

    case "gear":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M10 2l1.5 3h3l1.5 2-2 2.5 2 2.5-1.5 2h-3L10 17l-1.5-3h-3L4 12l2-2.5L4 7l1.5-2h3L10 2z" />
        </svg>
      );

    default:
      return null;
  }
}

interface SidebarProps {
  readonly open?: boolean;
  readonly onClose?: () => void;
}

export default function Sidebar({ open = false, onClose }: SidebarProps) {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLLIElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const isAdmin = user?.app_metadata?.role === "admin";

  useEffect(() => {
    if (open) {
      closeButtonRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!settingsOpen) {
      return;
    }

    function handleOutsideClick(event: MouseEvent) {
      if (
        settingsRef.current &&
        !settingsRef.current.contains(event.target as Node)
      ) {
        setSettingsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [settingsOpen]);

  const handleThemeChange = (selectedTheme: "light" | "dark") => {
    if (theme !== selectedTheme) {
      toggleTheme();
    }

    setSettingsOpen(false);
  };

  const closeSidebar = () => {
    onClose?.();
    document.getElementById("dashboard-menu-trigger")?.focus();
  };

  const isDark = theme === "dark";

  const visibleNavItems = navItems.filter(
    (item) =>
      isDashboardFeatureEnabled(item.feature) && (isAdmin || item.to === "/"),
  );

  return (
    <>
      <button
        type="button"
        aria-label="Close dashboard navigation"
        tabIndex={open ? 0 : -1}
        inert={!open}
        className={[
          "fixed inset-0 z-40 bg-black/30 transition-opacity duration-200",
          open
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        ].join(" ")}
        onClick={closeSidebar}
      />

      <aside
        id="dashboard-sidebar"
        inert={!open}
        className={[
          "fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col",
          isDark ? "bg-black text-white" : "bg-blue-100 text-black",
          "border-r border-blue-700 shadow-xl",
          "transition-transform duration-250 ease-out",
          open ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
        style={{ fontFamily: "var(--font-dashboard)" }}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-blue-700 px-4">
          <div className="flex items-center gap-3">
            <img
              src="/Logo.png"
              alt="Cup&Commit"
              className="h-8 w-auto"
              width={32}
              height={32}
            />

            <span
              className={[
                "text-lg font-bold tracking-tight",
                isDark ? "text-white" : "text-black",
              ].join(" ")}
            >
              Cup&Commit
            </span>
          </div>

          <button
            type="button"
            ref={closeButtonRef}
            aria-label="Close dashboard navigation"
            className={[
              "inline-flex h-10 w-10 items-center justify-center rounded-full",
              "transition-colors focus:outline-none focus:ring-2 focus:ring-blue-700",
              isDark
                ? "text-white hover:bg-blue-700 hover:text-white"
                : "text-black hover:bg-blue-700 hover:text-white",
            ].join(" ")}
            onClick={closeSidebar}
          >
            <span className="text-2xl leading-none" aria-hidden="true">
              ×
            </span>
          </button>
        </div>

        <nav
          className="flex-1 overflow-y-auto px-3 py-4"
          aria-label="Dashboard navigation"
        >
          <ul className="space-y-1">
            {visibleNavItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === "/"}
                  onClick={closeSidebar}
                  className={({ isActive }) =>
                    [
                      "flex items-center gap-3 rounded-lg px-3 py-3",
                      "text-sm font-medium transition-colors",
                      isActive
                        ? "bg-blue-700 text-white"
                        : [
                            isDark ? "text-white" : "text-black",
                            "hover:bg-blue-700 hover:text-white",
                          ].join(" "),
                    ].join(" ")
                  }
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                    <NavIcon name={item.icon} />
                  </span>

                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}

            {isDashboardFeatureEnabled("settings") ? (
              <li ref={settingsRef} className="relative">
                <button
                  type="button"
                  aria-expanded={settingsOpen}
                  aria-controls="sidebar-settings-menu"
                  onClick={() => setSettingsOpen((current) => !current)}
                  className={[
                    "flex w-full items-center gap-3 rounded-lg px-3 py-3",
                    "text-sm font-medium transition-colors",
                    settingsOpen
                      ? "bg-blue-700 text-white"
                      : [
                          isDark ? "text-white" : "text-black",
                          "hover:bg-blue-700 hover:text-white",
                        ].join(" "),
                  ].join(" ")}
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                    <NavIcon name="gear" />
                  </span>

                  <span className="flex-1 text-left">Settings</span>

                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                    className={[
                      "transition-transform duration-200",
                      settingsOpen ? "rotate-180" : "",
                    ].join(" ")}
                  >
                    <path d="M5.5 7.5 10 12l4.5-4.5 1 1L10 14 4.5 8.5l1-1z" />
                  </svg>
                </button>

                {settingsOpen && (
                  <div
                    id="sidebar-settings-menu"
                    className={[
                      "mt-1 rounded-lg border p-2",
                      isDark
                        ? "border-blue-700 bg-black"
                        : "border-blue-700 bg-white",
                    ].join(" ")}
                  >
                    <button
                      type="button"
                      onClick={() => handleThemeChange("light")}
                      className={[
                        "flex w-full items-center justify-between rounded-md px-3 py-2",
                        "text-sm font-medium transition-colors",
                        theme === "light"
                          ? "bg-blue-700 text-white"
                          : [
                              isDark ? "text-white" : "text-black",
                              "hover:bg-blue-700 hover:text-white",
                            ].join(" "),
                      ].join(" ")}
                    >
                      <span>Light</span>

                      {theme === "light" && <span aria-hidden="true">✓</span>}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleThemeChange("dark")}
                      className={[
                        "mt-1 flex w-full items-center justify-between rounded-md px-3 py-2",
                        "text-sm font-medium transition-colors",
                        theme === "dark"
                          ? "bg-blue-700 text-white"
                          : [
                              isDark ? "text-white" : "text-black",
                              "hover:bg-blue-700 hover:text-white",
                            ].join(" "),
                      ].join(" ")}
                    >
                      <span>Dark</span>

                      {theme === "dark" && <span aria-hidden="true">✓</span>}
                    </button>
                  </div>
                )}
              </li>
            ) : null}
          </ul>
        </nav>

        <div className="border-t border-blue-700 p-4">
          <p className={isDark ? "text-xs text-white" : "text-xs text-black"}>
            Build Me Admin
          </p>
          <p className={isDark ? "text-xs text-white" : "text-xs text-black"}>
            v0.1.0
          </p>
        </div>
      </aside>
    </>
  );
}
