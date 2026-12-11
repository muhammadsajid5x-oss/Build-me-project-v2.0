import { useTheme } from "../services/themeContext";

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <section
      aria-labelledby="settings-heading"
      style={{ fontFamily: "var(--font-dashboard)" }}
    >
      <h1 id="settings-heading" className="text-2xl font-bold text-black">
        Settings
      </h1>

      <p className="mt-1 text-sm text-black">Appearance settings.</p>

      <div className="mt-6 max-w-md rounded-lg border border-black bg-white p-4">
        <h2 className="mb-3 text-lg font-semibold text-black">Appearance</h2>

        <div className="flex items-center justify-between pt-2">
          <span className="text-black">Theme</span>

          <button
            onClick={toggleTheme}
            className={`rounded px-3 py-1 text-sm font-medium transition-colors ${
              theme === "light"
                ? "bg-blue-700 text-white hover:bg-blue-700"
                : "bg-blue-100 text-black hover:bg-blue-100"
            }`}
          >
            {theme === "light" ? "Switch to Dark" : "Switch to Light"}
          </button>
        </div>
      </div>
    </section>
  );
}
