import { useEffect, useRef, useState } from "react";
import { useTheme } from "../services/themeContext";

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        settingsRef.current &&
        !settingsRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isOpen]);

  const handleThemeChange = (selectedTheme: "light" | "dark") => {
    if (theme !== selectedTheme) {
      toggleTheme();
    }

    setIsOpen(false);
  };

  return (
    <section
      ref={settingsRef}
      aria-labelledby="settings-heading"
      style={{ fontFamily: "var(--font-dashboard)" }}
      className="relative"
    >
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        aria-controls="settings-panel"
        className="rounded-lg border border-black bg-black px-4 py-2 text-sm font-semibold text-white transition-colors hover:border-blue-700 hover:bg-blue-700"
      >
        Settings
      </button>

      {isOpen && (
        <div
          id="settings-panel"
          role="dialog"
          aria-label="Settings"
          className="absolute right-0 top-12 z-50 w-72 rounded-lg border border-black bg-white p-4 shadow-lg"
        >
          <div className="mb-4">
            <h1 id="settings-heading" className="text-lg font-bold text-black">
              Settings
            </h1>

            <p className="mt-1 text-sm text-black">Appearance settings.</p>
          </div>

          <div>
            <h2 className="mb-3 text-sm font-semibold text-black">
              Appearance
            </h2>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleThemeChange("light")}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  theme === "light"
                    ? "border-blue-700 bg-blue-700 text-white"
                    : "border-black bg-white text-black hover:border-blue-700 hover:bg-blue-700 hover:text-white"
                }`}
              >
                <span>Light</span>

                {theme === "light" && <span aria-hidden="true">✓</span>}
              </button>

              <button
                type="button"
                onClick={() => handleThemeChange("dark")}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  theme === "dark"
                    ? "border-blue-700 bg-blue-700 text-white"
                    : "border-black bg-white text-black hover:border-blue-700 hover:bg-blue-700 hover:text-white"
                }`}
              >
                <span>Dark</span>

                {theme === "dark" && <span aria-hidden="true">✓</span>}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
