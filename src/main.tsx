import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import AdminApp from "./admin/AdminApp.tsx";
import StartLinkPage from "./StartLinkPage.tsx";
import LinkDevicePage from "./LinkDevicePage.tsx";
import { AuthProvider } from "./context/AuthContext.tsx"; // Import the AuthProvider
import ServersPage from "./pages/ServersPage.tsx";
import { startWithBrand } from "./lib/brand";
import { takeInviteFromUrl } from "./lib/invite";
import "./index.css";

takeInviteFromUrl();

const root = ReactDOM.createRoot(document.getElementById("root")!);
startWithBrand(() => root.render(
  <React.StrictMode>
    {location.pathname.startsWith("/admin") ? (
      <AdminApp />
    ) : location.pathname === "/servers" ? (
      <ServersPage />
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
));
