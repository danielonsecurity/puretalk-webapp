package chat.puretalk.app;

import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;

/**
 * While it runs, Android leaves the app and its connection alone in the background. Only when
 * someone turned on notifications and is logged in. The connection itself is the web page's.
 */
public class StayConnectedService extends Service {
    static final String TURN_OFF = "turn_off";
    /** Logged in on this server; empty: not logged in. */
    static String server = "";

    static void update(Context c) {
        boolean on = !server.isEmpty() && c.getSharedPreferences("app", MODE_PRIVATE).getBoolean("background", false) && Notifications.allowed(c);
        if (!on) {
            stop(c);
            return;
        }
        try {
            c.startForegroundService(new Intent(c, StayConnectedService.class));
        } catch (IllegalStateException e) {
            // Not allowed from the background: onResume tries again.
        }
    }

    static void stop(Context c) {
        c.stopService(new Intent(c, StayConnectedService.class));
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int id) {
        if (intent != null && TURN_OFF.equals(intent.getAction())) {
            getSharedPreferences("app", MODE_PRIVATE).edit().putBoolean("background", false).apply();
            stopSelf();
            return START_NOT_STICKY;
        }
        if (Build.VERSION.SDK_INT >= 34) startForeground(Notifications.CONNECTED, Notifications.connected(this, server), ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(Notifications.CONNECTED, Notifications.connected(this, server));
        return START_NOT_STICKY; // without the page there's no connection to keep
    }

    /** Swiped away from the recent apps: that means quit. */
    @Override
    public void onTaskRemoved(Intent root) {
        stopSelf();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
