package chat.puretalk.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;

final class Notifications {
    static final int CONNECTED = 1;
    private static final int MESSAGE = 2;

    private Notifications() {}

    private static NotificationManager manager(Context c) {
        return c.getSystemService(NotificationManager.class);
    }

    static boolean allowed(Context c) {
        return manager(c).areNotificationsEnabled();
    }

    private static PendingIntent open(Context c) {
        Intent app = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 0, app, PendingIntent.FLAG_IMMUTABLE);
    }

    private static Notification.Builder build(Context c, String channel, int name, int importance) {
        manager(c).createNotificationChannel(new NotificationChannel(channel, c.getString(name), importance));
        return new Notification.Builder(c, channel).setSmallIcon(R.drawable.ic_notification).setContentIntent(open(c));
    }

    /** The newest message, in place of the one before. On a locked screen that hides private content, only that there is one. */
    static void message(Context c, String title, String body) {
        if (!allowed(c)) return;
        String channel = "messages";
        Notification hidden = build(c, channel, R.string.channel_messages, NotificationManager.IMPORTANCE_HIGH).setContentTitle(c.getString(R.string.new_message)).build();
        manager(c).notify(MESSAGE, build(c, channel, R.string.channel_messages, NotificationManager.IMPORTANCE_HIGH)
                .setContentTitle(cut(title, 100)).setContentText(cut(body, 500)).setStyle(new Notification.BigTextStyle().bigText(cut(body, 500)))
                .setCategory(Notification.CATEGORY_MESSAGE).setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(hidden).setAutoCancel(true).build());
    }

    static void clearMessages(Context c) {
        manager(c).cancel(MESSAGE);
    }

    static Notification connected(Context c, String server) {
        PendingIntent stop = PendingIntent.getService(c, 0, new Intent(c, StayConnectedService.class).setAction(StayConnectedService.TURN_OFF), PendingIntent.FLAG_IMMUTABLE);
        return build(c, "connection", R.string.channel_connection, NotificationManager.IMPORTANCE_LOW)
                .setContentTitle(c.getString(R.string.connected)).setContentText(cut(server, 100)).setOngoing(true)
                .setVisibility(Notification.VISIBILITY_SECRET)
                .addAction(new Notification.Action.Builder(null, c.getString(R.string.turn_off), stop).build()).build();
    }

    private static String cut(String s, int n) {
        return s == null ? "" : s.length() > n ? s.substring(0, n) + "…" : s;
    }
}
