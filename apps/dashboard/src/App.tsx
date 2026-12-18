import { useMemo } from "react";
import { RouterProvider } from "react-router-dom";
import {
  ThemeProvider as MuiThemeProvider,
  createTheme,
} from "@mui/material/styles";

import { router } from "./routes/router";
import { AuthProvider } from "./auth/AuthContext";
import { ThemeProvider, useTheme } from "./services/themeContext";

function DashboardTheme() {
  const { theme } = useTheme();

  const muiTheme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: theme,
          primary: {
            main: "#1D4ED8",
          },
          background: {
            default: theme === "dark" ? "#000000" : "#FFFFFF",
            paper: theme === "dark" ? "#000000" : "#FFFFFF",
          },
          text: {
            primary: theme === "dark" ? "#FFFFFF" : "#000000",
            secondary: theme === "dark" ? "#FFFFFF" : "#000000",
          },
        },
        typography: {
          fontFamily:
            'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        },
      }),
    [theme],
  );

  return (
    <MuiThemeProvider theme={muiTheme}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </MuiThemeProvider>
  );
}

function App() {
  return (
    <ThemeProvider>
      <DashboardTheme />
    </ThemeProvider>
  );
}

export default App;
