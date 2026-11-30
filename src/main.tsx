import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import AdminApp from "./admin/AdminApp.tsx";
import StartLinkPage from "./StartLinkPage.tsx";
import LinkDevicePage from "./LinkDevicePage.tsx";
import { AuthProvider } from "./context/AuthContext.tsx"; // Import the AuthProvider
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {location.pathname.startsWith("/admin") ? (
      <AdminApp />
    ) : location.pathname === "/link" ? (
      <LinkDevicePage />
    ) : location.pathname.startsWith("/start/") ? (
      <StartLinkPage payload={decodeURIComponent(location.pathname.slice("/start/".length))} />
    ) : (
      <AuthProvider>
        <App />
      </AuthProvider>
    )}
  </React.StrictMode>,
);
