import { NavLink } from "react-router-dom";

const navItems = [
  { to: "/", label: "Dashboard", icon: "grid" },
  { to: "/analytics", label: "Analytics", icon: "chart" },
  { to: "/requests", label: "Requests", icon: "inbox" },
  { to: "/feedback", label: "Feedback", icon: "feedback" },
  { to: "/talk-to-us", label: "Talk To Us", icon: "message" },
  { to: "/leads", label: "Leads", icon: "leads" },
  { to: "/bookings", label: "Bookings", icon: "calendar" },
  { to: "/invoices", label: "Invoices", icon: "invoice" },
  { to: "/settings", label: "Settings", icon: "gear" },
] as const;

function NavIcon({ name }: { readonly name: string }) {
  switch (name) {
    case "grid":
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M3 3h6v6H3V3zm8 0h6v6h-6V3zM3 11h6v6H3v-6zm8 0h6v6h-6v-6z" />
        </svg>
      );
    case "chart":
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M3 17V7h3v10H3zm5.5 0V3h3v14h-3zM14 17v-7h3v7h-3z" />
        </svg>
      );
    case "inbox":
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M3 4h14v12H3V4zm2 2v8h10V6H5z" />
          <path d="M5 7h10l-5 4-5-4z" />
        </svg>
      );
    case "feedback":
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M3 4.5A2.5 2.5 0 015.5 2h9A2.5 2.5 0 0117 4.5v6A2.5 2.5 0 0114.5 13H9l-4.5 4v-4.7A2.5 2.5 0 013 10.5v-6z" />
          <path d="M6 6h8v1.5H6V6zm0 3h5v1.5H6V9z" />
        </svg>
      );
    case "message":
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M3 4.5A2.5 2.5 0 015.5 2h9A2.5 2.5 0 0117 4.5v6a2.5 2.5 0 01-2.5 2.5H9l-4.5 4v-4.7A2.5 2.5 0 013 10.5v-6z" />
          <path d="M6 6h8v1.5H6V6zm0 3h5v1.5H6V9z" />
        </svg>
      );
    case "leads":
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M10 2a4 4 0 110 8 4 4 0 010-8zm-7 15a7 7 0 0114 0H3zm13-8a3 3 0 11-1.5 5.6A8.5 8.5 0 0117.5 17H19a1 1 0 001-1 7 7 0 00-4-6.3z" />
        </svg>
      );
    case "calendar":
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M5 2h2v2h6V2h2v2h2v14H3V4h2V2zm0 6v8h10V8H5z" />
        </svg>
      );
    case "invoice":
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M5 2h10v16l-2-1-2 1-2-1-2 1-2-1-2 1V2h2zm2 4v2h6V6H7zm0 4v2h6v-2H7zm0 4v2h4v-2H7z" />
        </svg>
      );
    case "gear":
      return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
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
  return (
    <>
      {open ? (
        <button
          type="button"
          aria-label="Close dashboard navigation"
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      ) : null}

      <aside
        className={[
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-gray-900 text-gray-300 transition-transform duration-200 lg:static lg:z-auto lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
          "lg:h-auto lg:min-h-full lg:shrink-0",
        ].join(" ")}
      >
        <nav
          className="flex-1 overflow-y-auto px-3 py-4"
          aria-label="Dashboard navigation"
        >
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === "/"}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-gray-800 text-white"
                        : "text-gray-400 hover:bg-gray-800/50 hover:text-white"
                    }`
                  }
                >
                  <NavIcon name={item.icon} />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-gray-800 p-4">
          <p className="text-xs text-gray-500">Build Me Admin</p>
          <p className="text-xs text-gray-600">v0.1.0</p>
        </div>
      </aside>
    </>
  );
}
