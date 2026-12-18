import { useState } from "react";
import { Link } from "react-router-dom";
import { isDashboardFeatureEnabled } from "../../config/dashboardFeatures";
import { SearchBar } from "./SearchBar";
import { NotificationBell } from "./NotificationBell";
import { ProfileMenu } from "../ProfileMenu";

export interface NavbarProps {
  readonly onSearch?: (query: string) => void;
  readonly searchValue?: string;
  readonly notificationEndpoint?: string;
  readonly notificationPollInterval?: number;
  readonly sidebarOpen?: boolean;
  readonly onMenuClick?: () => void;
}

export function Navbar({
  onSearch,
  searchValue = "",
  notificationEndpoint = "api/v1/notifications",
  notificationPollInterval = 30000,
  sidebarOpen = false,
  onMenuClick,
}: NavbarProps) {
  const [internalSearch, setInternalSearch] = useState(searchValue);

  const handleSearch = (query: string) => {
    setInternalSearch(query);
    onSearch?.(query);
  };

  const isSearchEnabled = isDashboardFeatureEnabled("search");
  const areNotificationsEnabled = isDashboardFeatureEnabled("notifications");

  return (
    <header
      className="relative z-30 border-b bg-white"
      style={{
        borderColor: "var(--brand-black)",
        color: "var(--brand-black)",
        fontFamily: "var(--font-dashboard)",
      }}
    >
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex min-h-16 w-full max-w-7xl min-w-0 items-center gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8"
      >
        <button
          type="button"
          id="dashboard-menu-trigger"
          aria-controls="dashboard-sidebar"
          className="relative -left-12 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-black hover:bg-blue-100 hover:text-black focus:outline-none focus:ring-2 focus:ring-blue-700"
          aria-label={
            sidebarOpen
              ? "Close dashboard navigation"
              : "Open dashboard navigation"
          }
          aria-expanded={sidebarOpen}
          onClick={onMenuClick}
        >
          <span className="sr-only">
            {sidebarOpen ? "Close navigation" : "Open navigation"}
          </span>
          <span className="text-xl" aria-hidden="true">
            {sidebarOpen ? "×" : "☰"}
          </span>
        </button>

        <Link
          to="/"
          aria-label="Go to dashboard home"
          className="inline-flex min-w-0 shrink-0 items-center gap-2 rounded-md text-black focus:outline-none focus:ring-2 focus:ring-blue-700 focus:ring-offset-2"
        >
          <img
            src="/Logo.png"
            alt="Cup&Commit"
            className="h-8 w-auto"
            width={32}
            height={32}
          />
          <span className="hidden text-lg font-bold tracking-tight text-black sm:inline">
            Cup&Commit
          </span>
        </Link>

        {isSearchEnabled && (
          <div className="hidden min-w-0 flex-1 items-center justify-center sm:flex">
            <div className="w-full max-w-md">
              <SearchBar
                value={internalSearch}
                onChange={handleSearch}
                placeholder="Search dashboard..."
              />
            </div>
          </div>
        )}

        <div className="ml-auto flex min-w-0 shrink-0 items-center gap-1 sm:gap-2">
          {isSearchEnabled && (
            <div className="sm:hidden">
              <SearchBar
                value={internalSearch}
                onChange={handleSearch}
                placeholder="Search..."
                className="w-[min(32vw,10rem)]"
              />
            </div>
          )}

          {areNotificationsEnabled && (
            <NotificationBell
              endpoint={notificationEndpoint}
              pollInterval={notificationPollInterval}
            />
          )}

          <ProfileMenu />
        </div>
      </nav>
    </header>
  );
}
