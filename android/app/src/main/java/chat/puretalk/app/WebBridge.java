package chat.puretalk.app;

import android.webkit.JavascriptInterface;

/** What the web app can ask of the app (src/lib/native.ts). Only the app's own page runs here; it has no frames. */
final class WebBridge {
    private final MainActivity app;

    WebBridge(MainActivity app) {
        this.app = app;
    }

    @JavascriptInterface
    public void notify(String title, String body) {
        Notifications.message(app, title, body);
    }

    @JavascriptInterface
    public void openUrl(String url) {
        app.runOnUiThread(() -> app.openOutside(url));
    }

    @JavascriptInterface
    public void setTheme(boolean dark) {
        app.runOnUiThread(() -> app.setDark(dark));
    }

    @JavascriptInterface
    public String background() {
        if (!Notifications.allowed(app)) return android.os.Build.VERSION.SDK_INT < 33 || app.settings().getBoolean("asked", false) ? "blocked" : "off";
        return app.settings().getBoolean("background", false) ? "on" : "off";
    }

    @JavascriptInterface
    public void setBackground(boolean on) {
        if (on) {
            app.runOnUiThread(app::turnOnNotifications);
            return;
        }
        app.settings().edit().putBoolean("background", false).commit(); // background() is asked right after
        app.runOnUiThread(() -> StayConnectedService.update(app));
    }

    /** The server someone is logged in on; empty when logged out. */
    @JavascriptInterface
    public void session(String server) {
        app.runOnUiThread(() -> {
            StayConnectedService.server = server == null ? "" : server;
            StayConnectedService.update(app);
        });
    }
}
