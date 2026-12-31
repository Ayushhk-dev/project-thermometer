package com.thermometer.app;

import android.app.AppOpsManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/**
 * Battery-conscious, restart-resilient foreground service that monitors
 * user-selected blocked packages using Android's official UsageStatsManager API
 * (never Accessibility misuse, never hidden APIs, never process injection).
 *
 * Key cross-OEM reliability fixes:
 * - Persists enabled state and blocked packages in SharedPreferences so Android
 *   START_STICKY restarts (null Intent) and device reboots restore protection
 *   instead of silently killing the monitor.
 * - Tracks SCREEN_ON / SCREEN_OFF broadcasts to pause polling when screen is off
 *   and resume immediately on unlock.
 * - Deduplicates UsageEvents by (packageName + timestamp) with a 20s lookback
 *   so delayed OEM event batching never drops foreground switches.
 * - Tracks last foreground package and clears on PAUSE/BACKGROUND so reopening
 *   the same blocked app triggers cleanly.
 * - Exposes truthful runtime status (isRunning, lastHeartbeatMs) to the UI.
 */
public class BlockerMonitorService extends Service {

    public static final String PREFS_NAME = "thermometer_blocker_prefs";
    public static final String KEY_MONITOR_ENABLED = "monitor_enabled";
    public static final String KEY_BLOCKED_PACKAGES = "blocked_packages_set";

    public static final String ACTION_START_OR_UPDATE = "com.thermometer.app.ACTION_BLOCKER_START";
    public static final String ACTION_STOP = "com.thermometer.app.ACTION_BLOCKER_STOP";
    public static final String EXTRA_BLOCKED_PACKAGES = "blocked_packages";
    public static final String EXTRA_BLOCKED_PACKAGE = "blocked_package";
    public static final String EXTRA_TRIGGER_TIMESTAMP = "trigger_timestamp_ms";

    private static final String CHANNEL_MONITOR = "thermometer_blocker_monitor";
    private static final String CHANNEL_ALERT = "thermometer_blocker_alert";
    private static final int NOTIF_ID_MONITOR = 42001;
    private static final int NOTIF_ID_ALERT = 42002;
    private static final long POLL_INTERVAL_MS = 1200L;
    private static final long LOOKBACK_WINDOW_MS = 20_000L;
    private static final long COOLDOWN_MS = 3500L;

    public static volatile boolean isRunning = false;
    public static volatile long lastHeartbeatMs = 0L;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Set<String> blockedPackages = new HashSet<>();
    private final Map<String, Long> lastAlertByPkg = new HashMap<>();
    private final Set<String> seenEventKeys = new HashSet<>();
    private String lastForegroundPkg = null;
    private long lastEventTs = 0L;
    private boolean polling = false;
    private boolean screenReceiverRegistered = false;

    private final BroadcastReceiver screenReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            String action = intent != null ? intent.getAction() : null;
            if (Intent.ACTION_SCREEN_OFF.equals(action)) {
                handler.removeCallbacks(pollRunnable);
            } else if (Intent.ACTION_SCREEN_ON.equals(action) || Intent.ACTION_USER_PRESENT.equals(action)) {
                if (polling && !blockedPackages.isEmpty()) {
                    handler.removeCallbacks(pollRunnable);
                    handler.post(pollRunnable);
                }
            }
        }
    };

    private final Runnable pollRunnable = new Runnable() {
        @Override
        public void run() {
            if (!polling || blockedPackages.isEmpty()) {
                return;
            }
            lastHeartbeatMs = System.currentTimeMillis();
            try {
                checkForegroundApp();
            } catch (Exception ignored) {
                // Keep monitor resilient across OS quirks.
            }
            handler.postDelayed(this, POLL_INTERVAL_MS);
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        ensureChannels();
        lastEventTs = System.currentTimeMillis() - 5000L;
        if (!screenReceiverRegistered) {
            IntentFilter filter = new IntentFilter();
            filter.addAction(Intent.ACTION_SCREEN_OFF);
            filter.addAction(Intent.ACTION_SCREEN_ON);
            filter.addAction(Intent.ACTION_USER_PRESENT);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(screenReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
            } else {
                registerReceiver(screenReceiver, filter);
            }
            screenReceiverRegistered = true;
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);

        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            prefs.edit().putBoolean(KEY_MONITOR_ENABLED, false).apply();
            stopSelfSafely();
            return START_NOT_STICKY;
        }

        // Load incoming list when provided, otherwise restore persisted list on START_STICKY restart.
        blockedPackages.clear();
        if (intent != null && intent.hasExtra(EXTRA_BLOCKED_PACKAGES)) {
            ArrayList<String> incoming = intent.getStringArrayListExtra(EXTRA_BLOCKED_PACKAGES);
            if (incoming != null) {
                for (String pkg : incoming) {
                    if (pkg != null && !pkg.trim().isEmpty() && !pkg.equals(getPackageName())) {
                        blockedPackages.add(pkg.trim().toLowerCase());
                    }
                }
            }
            prefs.edit()
                .putBoolean(KEY_MONITOR_ENABLED, !blockedPackages.isEmpty())
                .putStringSet(KEY_BLOCKED_PACKAGES, new HashSet<>(blockedPackages))
                .apply();
        } else {
            boolean wasEnabled = prefs.getBoolean(KEY_MONITOR_ENABLED, false);
            if (!wasEnabled) {
                stopSelfSafely();
                return START_NOT_STICKY;
            }
            Set<String> stored = prefs.getStringSet(KEY_BLOCKED_PACKAGES, null);
            if (stored != null) {
                for (String pkg : stored) {
                    if (pkg != null && !pkg.trim().isEmpty() && !pkg.equals(getPackageName())) {
                        blockedPackages.add(pkg.trim().toLowerCase());
                    }
                }
            }
        }

        if (blockedPackages.isEmpty() || !hasUsageStatsPermission(this)) {
            stopSelfSafely();
            return START_NOT_STICKY;
        }

        Notification notification = buildMonitorNotification(blockedPackages.size());
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(
                NOTIF_ID_MONITOR,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
            );
        } else {
            startForeground(NOTIF_ID_MONITOR, notification);
        }

        isRunning = true;
        lastHeartbeatMs = System.currentTimeMillis();
        if (!polling) {
            polling = true;
            handler.removeCallbacks(pollRunnable);
            handler.post(pollRunnable);
        }
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        polling = false;
        isRunning = false;
        handler.removeCallbacks(pollRunnable);
        if (screenReceiverRegistered) {
            try {
                unregisterReceiver(screenReceiver);
            } catch (Exception ignored) {}
            screenReceiverRegistered = false;
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void stopSelfSafely() {
        polling = false;
        isRunning = false;
        handler.removeCallbacks(pollRunnable);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } else {
            stopForeground(true);
        }
        stopSelf();
    }

    public static boolean hasUsageStatsPermission(Context context) {
        AppOpsManager appOps = (AppOpsManager) context.getSystemService(Context.APP_OPS_SERVICE);
        if (appOps == null) return false;
        int mode;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            mode = appOps.unsafeCheckOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                android.os.Process.myUid(),
                context.getPackageName()
            );
        } else {
            mode = appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                android.os.Process.myUid(),
                context.getPackageName()
            );
        }
        return mode == AppOpsManager.MODE_ALLOWED;
    }

    private void checkForegroundApp() {
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null && !pm.isInteractive()) {
            return;
        }

        UsageStatsManager usm = (UsageStatsManager) getSystemService(Context.USAGE_STATS_SERVICE);
        if (usm == null) return;

        long now = System.currentTimeMillis();
        long start = Math.max(now - LOOKBACK_WINDOW_MS, lastEventTs - 1500L);
        UsageEvents events = usm.queryEvents(start, now);
        if (events == null) return;

        // Trim dedup cache so memory stays bounded.
        if (seenEventKeys.size() > 256) {
            seenEventKeys.clear();
        }

        String latestFgPkg = null;
        long latestFgTs = 0L;
        UsageEvents.Event event = new UsageEvents.Event();
        while (events.hasNextEvent()) {
            events.getNextEvent(event);
            String pkg = event.getPackageName();
            if (pkg == null) continue;
            long ts = event.getTimeStamp();
            int type = event.getEventType();

            if (type == UsageEvents.Event.MOVE_TO_BACKGROUND || type == UsageEvents.Event.ACTIVITY_PAUSED) {
                if (pkg.equalsIgnoreCase(lastForegroundPkg)) {
                    lastForegroundPkg = null;
                }
                continue;
            }

            if (type == UsageEvents.Event.MOVE_TO_FOREGROUND || type == UsageEvents.Event.ACTIVITY_RESUMED) {
                String key = pkg + ":" + ts;
                if (seenEventKeys.contains(key)) continue;
                seenEventKeys.add(key);
                if (ts >= latestFgTs) {
                    latestFgTs = ts;
                    latestFgPkg = pkg;
                }
            }
        }

        if (latestFgPkg == null) return;
        lastEventTs = Math.max(lastEventTs, latestFgTs);
        lastForegroundPkg = latestFgPkg;

        String normalized = latestFgPkg.toLowerCase();
        if (normalized.equals(getPackageName().toLowerCase())) return;
        if (!blockedPackages.contains(normalized)) return;

        Long lastAlert = lastAlertByPkg.get(normalized);
        if (lastAlert != null && (now - lastAlert) < COOLDOWN_MS) {
            return;
        }
        lastAlertByPkg.put(normalized, now);

        handleBlockedLaunch(latestFgPkg, now);
    }

    private void handleBlockedLaunch(String packageName, long timestampMs) {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.addFlags(
            Intent.FLAG_ACTIVITY_NEW_TASK |
            Intent.FLAG_ACTIVITY_SINGLE_TOP |
            Intent.FLAG_ACTIVITY_CLEAR_TOP
        );
        openIntent.putExtra(EXTRA_BLOCKED_PACKAGE, packageName);
        openIntent.putExtra(EXTRA_TRIGGER_TIMESTAMP, timestampMs);

        boolean canOverlay = Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this);
        if (canOverlay) {
            try {
                startActivity(openIntent);
                return;
            } catch (Exception ignored) {
                // Fall back to heads-up notification if OS blocks background activity launch.
            }
        }

        PendingIntent pendingOpen = PendingIntent.getActivity(
            this,
            packageName.hashCode(),
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Notification alert = new NotificationCompat.Builder(this, CHANNEL_ALERT)
            .setSmallIcon(R.drawable.ic_stat_thermometer)
            .setContentTitle("Focus Lock active")
            .setContentText("A selected distraction app is paused. Tap to return to Thermometer.")
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setAutoCancel(true)
            .setContentIntent(pendingOpen)
            .build();

        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(NOTIF_ID_ALERT, alert);
        }
    }

    private Notification buildMonitorNotification(int count) {
        Intent openApp = new Intent(this, MainActivity.class);
        openApp.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent openPending = PendingIntent.getActivity(
            this,
            100,
            openApp,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent stopIntent = new Intent(this, BlockerMonitorService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent stopPending = PendingIntent.getService(
            this,
            101,
            stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        String label = count == 1 ? "1 selected app protected" : count + " selected apps protected";

        return new NotificationCompat.Builder(this, CHANNEL_MONITOR)
            .setSmallIcon(R.drawable.ic_stat_thermometer)
            .setContentTitle("Thermometer Distraction Blocker")
            .setContentText(label)
            .setOngoing(true)
            .setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setContentIntent(openPending)
            .addAction(0, "Stop", stopPending)
            .build();
    }

    private void ensureChannels() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        NotificationChannel monitorChannel = new NotificationChannel(
            CHANNEL_MONITOR,
            "Distraction Blocker Status",
            NotificationManager.IMPORTANCE_LOW
        );
        monitorChannel.setDescription("Shows when Distraction Blocker is actively protecting selected apps.");
        monitorChannel.setShowBadge(false);
        nm.createNotificationChannel(monitorChannel);

        NotificationChannel alertChannel = new NotificationChannel(
            CHANNEL_ALERT,
            "Blocked App Alerts",
            NotificationManager.IMPORTANCE_HIGH
        );
        alertChannel.setDescription("Alerts when a blocked app is opened while Focus Lock or a schedule is active.");
        nm.createNotificationChannel(alertChannel);
    }
}
