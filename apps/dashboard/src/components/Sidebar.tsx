import { NavLink } from "react-router-dom";

const navItems = [
  { to: "/", label: "Dashboard", icon: "grid" },
  { to: "/analytics", label: "Analytics", icon: "chart" },
  { to: "/quick-wins", label: "Get Quick Wins", icon: "quick-wins" },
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

    case "leads":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M10 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm-7 15a7 7 0 0 1 14 0H3zm13-8a3 3 0 1 1-1.5 5.6A8.5 8.5 0 0 1 17.5 17H19a1 1 0 0 0 1-1 7 7 0 0 0-4-6.3z" />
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
  return (
    <>
      <button
        type="button"
        aria-label="Close dashboard navigation"
        aria-hidden={!open}
        tabIndex={open ? 0 : -1}
        className={[
          "fixed inset-0 z-40 bg-black/30 transition-opacity duration-200",
          open
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        ].join(" ")}
        onClick={onClose}
      />

      <aside
        aria-hidden={!open}
        className={[
          "fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col",
          "bg-(--sidebar-bg) text-(--sidebar-text)",
          "border-r border-(--border-primary) shadow-xl",
          "transition-transform duration-250 ease-out",
          open ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-(--border-primary) px-4">
          <div className="flex items-center gap-3">
            <img
              src="/Logo.png"
              alt="Cup&Commit"
              className="h-8 w-auto"
              width={32}
              height={32}
            />

            <span className="text-lg font-bold tracking-tight text-(--text-primary)">
              Cup&Commit
            </span>
          </div>

          <button
            type="button"
            aria-label="Close dashboard navigation"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-(--text-tertiary) transition-colors hover:bg-(--sidebar-hover) hover:text-(--text-primary) focus:outline-none focus:ring-2 focus:ring-(--border-focus)"
            onClick={onClose}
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
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === "/"}
                  onClick={onClose}
                  className={({ isActive }) =>
                    [
                      "flex items-center gap-3 rounded-lg px-3 py-3",
                      "text-sm font-medium transition-colors",
                      isActive
                        ? "bg-(--sidebar-active-bg) text-(--sidebar-active-text)"
                        : "text-(--sidebar-text) hover:bg-(--sidebar-hover) hover:text-(--text-primary)",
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
          </ul>
        </nav>

        <div className="border-t border-(--border-primary) p-4">
          <p className="text-xs text-(--text-muted)">Build Me Admin</p>
          <p className="text-xs text-(--text-muted)">v0.1.0</p>
        </div>
      </aside>
    </>
  );
}
