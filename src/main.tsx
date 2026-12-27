import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import AdminApp from "./admin/AdminApp.tsx";
import StartLinkPage from "./StartLinkPage.tsx";
import LinkDevicePage from "./LinkDevicePage.tsx";
import { AuthProvider } from "./context/AuthContext.tsx"; // Import the AuthProvider
import ServersPage from "./pages/ServersPage.tsx";
import { startWithBrand } from "./lib/brand";
import { takeInviteFromUrl, takeResetFromUrl } from "./lib/invite";
import ResetPasswordPage from "./pages/ResetPasswordPage.tsx";
import "./index.css";

takeInviteFromUrl();
const resetCode = takeResetFromUrl();
// The link opened in a tab that already has the app: only the part after # changes.
window.addEventListener("hashchange", () => {
  if (/^#(invite|setup|reset)=[a-f0-9]{32}$/.test(window.location.hash)) window.location.reload();
});

const root = ReactDOM.createRoot(document.getElementById("root")!);
startWithBrand(() => root.render(
  <React.StrictMode>
    {resetCode ? (
      <ResetPasswordPage code={resetCode} />
    ) : location.pathname.startsWith("/admin") ? (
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
