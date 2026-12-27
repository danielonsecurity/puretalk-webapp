package chat.puretalk.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JsResult;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * The web app (../../src), shown from files inside this app. Its pages never come from a server:
 * servers only answer its API calls. What a browser would do and a WebView doesn't is in WebBridge.
 */
public class MainActivity extends Activity {
    /** The address of the files in this app. ".invalid" can't exist on the internet. */
    private static final String HOST = "app.puretalk.invalid";
    private static final String START = "https://" + HOST + "/";
    /** Scripts only from this app, so nothing a server sends can run. */
    private static final String POLICY = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; "
            + "img-src 'self' https: data: blob: http://localhost:*; media-src 'self' https: data: blob: http://localhost:*; "
            + "connect-src 'self' https: wss: http://localhost:* ws://localhost:*; "
            + "frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'self'";

    private static final int PICK_FILE = 1;
    private static final int ASK_NOTIFICATIONS = 2;

    private FrameLayout root;
    private WebView web;
    private ValueCallback<Uri[]> filePicked;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        // Android 15 and newer draw apps behind the system bars; older ones as asked here.
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            }
            return v.onApplyWindowInsets(insets);
        });
        root.setFitsSystemWindows(Build.VERSION.SDK_INT < 30);
        setContentView(root);
        setDark((getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES);
        openWeb();
    }

    private void openWeb() {
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        // Servers needn't know the phone's model and exact Android version.
        s.setUserAgentString(s.getUserAgentString().replaceFirst("\\(Linux;[^)]*\\)", "(Linux; Android 10; K)"));
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        // Emulators' WebView (software/SwiftShader GPU) often won't composite hardware layers to
        // the screen; a software layer makes it paint there. Real devices keep full acceleration.
        if (isEmulator()) web.setLayerType(View.LAYER_TYPE_SOFTWARE, null);
        web.setWebViewClient(new Pages());
        web.setWebChromeClient(new Dialogs());
        web.addJavascriptInterface(new WebBridge(this), "PureTalkAndroid");
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl(START);
    }

    // --- pages -------------------------------------------------------------------------------

    private final class Pages extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (!HOST.equals(url.getHost())) return null; // a server: over the network
            String path = url.getPath() == null ? "/" : url.getPath();
            String name = path.substring(path.lastIndexOf('/') + 1);
            // Addresses without a file name are pages of the web app (/, /admin, /servers).
            return file(name.contains(".") ? path.substring(1) : "index.html");
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (HOST.equals(request.getUrl().getHost()) && "https".equals(request.getUrl().getScheme())) return false;
            openOutside(request.getUrl().toString()); // never a website inside the app
            return true;
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            root.removeView(view);
            view.destroy();
            openWeb();
            return true;
        }
    }

    private WebResourceResponse file(String path) {
        Map<String, String> headers = new HashMap<>();
        headers.put("X-Content-Type-Options", "nosniff");
        headers.put("Cache-Control", "no-cache");
        try {
            if (path.contains("..")) throw new IOException();
            InputStream in = getAssets().open("web/" + path);
            headers.put("Content-Security-Policy", POLICY);
            return new WebResourceResponse(type(path), "utf-8", 200, "OK", headers, in);
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", headers, new ByteArrayInputStream(new byte[0]));
        }
    }

    private static String type(String path) {
        switch (path.substring(path.lastIndexOf('.') + 1)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "woff2": return "font/woff2";
            case "json": return "application/json";
            default: return "application/octet-stream";
        }
    }

    /** In the browser, or the app the address belongs to (Telegram, email). */
    void openOutside(String address) {
        Uri url = Uri.parse(address);
        String scheme = String.valueOf(url.getScheme()).toLowerCase(java.util.Locale.ROOT);
        if (!scheme.equals("https") && !scheme.equals("http") && !scheme.equals("tg") && !scheme.equals("mailto")) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, url).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException e) {
            new AlertDialog.Builder(this).setMessage(getString(R.string.no_app, address)).setPositiveButton(android.R.string.ok, null).show();
        }
    }

    // --- alert(), confirm() and file inputs --------------------------------------------------

    private final class Dialogs extends WebChromeClient {
        @Override
        public boolean onJsAlert(WebView view, String url, String message, JsResult result) {
            new AlertDialog.Builder(MainActivity.this).setMessage(message)
                    .setPositiveButton(android.R.string.ok, null).setOnDismissListener(d -> result.confirm()).show();
            return true;
        }

        @Override
        public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
            new AlertDialog.Builder(MainActivity.this).setMessage(message)
                    .setPositiveButton(android.R.string.ok, (d, w) -> result.confirm())
                    .setNegativeButton(android.R.string.cancel, (d, w) -> result.cancel())
                    .setOnCancelListener(d -> result.cancel()).show();
            return true;
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (filePicked != null) filePicked.onReceiveValue(null);
            filePicked = callback;
            try {
                startActivityForResult(params.createIntent(), PICK_FILE);
            } catch (ActivityNotFoundException e) {
                filePicked = null;
                return false;
            }
            return true;
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != PICK_FILE || filePicked == null) return;
        filePicked.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        filePicked = null;
    }

    // --- notifications and staying connected -------------------------------------------------

    SharedPreferences settings() {
        return getSharedPreferences("app", MODE_PRIVATE);
    }

    void turnOnNotifications() {
        boolean asked = settings().getBoolean("asked", false);
        if (Notifications.allowed(this)) {
            settings().edit().putBoolean("background", true).apply();
            StayConnectedService.update(this);
        } else if (Build.VERSION.SDK_INT >= 33 && (!asked || shouldShowRequestPermissionRationale("android.permission.POST_NOTIFICATIONS"))) {
            settings().edit().putBoolean("asked", true).apply();
            requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, ASK_NOTIFICATIONS);
            return; // the answer comes below
        } else {
            startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
        }
        tellPage();
    }

    @Override
    public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        if (request != ASK_NOTIFICATIONS) return;
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) settings().edit().putBoolean("background", true).apply();
        StayConnectedService.update(this);
        tellPage();
    }

    private void tellPage() {
        web.evaluateJavascript("window.dispatchEvent(new Event('puretalk-notify'))", null);
    }

    @Override
    protected void onResume() {
        super.onResume();
        Notifications.clearMessages(this);
        StayConnectedService.update(this);
        tellPage();
    }

    // --- the window --------------------------------------------------------------------------

    private static boolean isEmulator() {
        String hw = Build.HARDWARE, fp = Build.FINGERPRINT, pr = Build.PRODUCT;
        return hw.contains("ranchu") || hw.contains("goldfish") || fp.contains("generic") || fp.contains("emulator") || pr.contains("sdk");
    }

    /** Colours behind the system bars, and their icons, as in the web app (src/theme.css). */
    void setDark(boolean dark) {
        root.setBackgroundColor(dark ? 0xff0c0d11 : 0xfff8fafc);
        if (Build.VERSION.SDK_INT >= 30) {
            int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            getWindow().getDecorView().post(() -> {
                WindowInsetsController bars = getWindow().getInsetsController();
                if (bars != null) bars.setSystemBarsAppearance(dark ? 0 : light, light);
            });
        } else {
            getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
        if (Build.VERSION.SDK_INT < 35) {
            getWindow().setStatusBarColor(dark ? 0xff0c0d11 : 0xfff8fafc);
            getWindow().setNavigationBarColor(dark ? 0xff0c0d11 : 0xfff8fafc);
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        Uri at = Uri.parse(String.valueOf(web.getUrl()));
        if (!"/".equals(at.getPath())) {
            web.loadUrl(START);
            return;
        }
        // The page closes a menu or goes back to its start. Else out of the way, still connected.
        web.evaluateJavascript("!!(window.puretalkBack && window.puretalkBack())", done -> {
            if (!"true".equals(done)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onDestroy() {
        // The connection is the page's: without it there's nothing to keep open.
        StayConnectedService.stop(this);
        root.removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
