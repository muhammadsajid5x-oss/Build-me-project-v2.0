import { RouterProvider } from "react-router-dom";
import {
  ThemeProvider as MuiThemeProvider,
  createTheme,
} from "@mui/material/styles";

import { router } from "./routes/router";
import { AuthProvider } from "./auth/AuthContext";
import { ThemeProvider } from "./services/themeContext";

const muiTheme = createTheme({
  palette: {
    primary: {
      main: "#2563eb",
    },
    background: {
      default: "#ffffff",
    },
  },
  typography: {
    fontFamily: "inherit",
  },
});

function App() {
  return (
    <MuiThemeProvider theme={muiTheme}>
      <ThemeProvider>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </ThemeProvider>
    </MuiThemeProvider>
  );
}

export default App;
