import { useState } from "react";
import { Outlet } from "react-router-dom";

import { Navbar } from "../components/Navbar/Navbar";
import Sidebar from "../components/Sidebar";

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div
      className="flex min-h-screen min-w-0 flex-col"
      style={{
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
        fontFamily: "var(--font-dashboard)",
      }}
    >
      <Navbar
        sidebarOpen={sidebarOpen}
        onMenuClick={() => {
          setSidebarOpen((current) => !current);
        }}
      />

      <div className="flex min-w-0 flex-1">
        <Sidebar
          open={sidebarOpen}
          onClose={() => {
            setSidebarOpen(false);
          }}
        />

        <main
          className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
          style={{
            backgroundColor: "var(--bg-primary)",
            color: "var(--text-primary)",
            fontFamily: "var(--font-dashboard)",
          }}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
