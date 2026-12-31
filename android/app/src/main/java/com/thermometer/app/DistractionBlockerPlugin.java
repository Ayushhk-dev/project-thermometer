package com.thermometer.app;

import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.BitmapDrawable;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.os.Process;
import android.provider.Settings;
import android.util.Base64;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Native Capacitor 8 plugin for Thermometer Distraction Blocker on Android.
 *
 * Uses least-intrusive Android APIs:
 * - MAIN + LAUNCHER <queries> intent filter instead of QUERY_ALL_PACKAGES.
 * - Real AppOpsManager check for Usage Access (PACKAGE_USAGE_STATS).
 * - Real Settings.canDrawOverlays check for SYSTEM_ALERT_WINDOW.
 * - Real PowerManager.isIgnoringBatteryOptimizations check for background reliability.
 * - Real UsageStatsManager queries for daily foreground screen time.
 * - Lightweight BlockerMonitorService for active focus/schedule protection.
 * - Never fabricates permission status or usage statistics.
 */
@CapacitorPlugin(name = "DistractionBlocker")
public class DistractionBlockerPlugin extends Plugin {

    private String pendingBlockedPackage = null;
    private long pendingBlockedTs = 0L;

    private boolean hasUsageStatsPermission() {
        Context context = getContext();
        AppOpsManager appOps = (AppOpsManager) context.getSystemService(Context.APP_OPS_SERVICE);
        if (appOps == null) return false;
        int mode;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            mode = appOps.unsafeCheckOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.getPackageName()
            );
        } else {
            mode = appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.getPackageName()
            );
        }
        return mode == AppOpsManager.MODE_ALLOWED;
    }

    private boolean hasOverlayPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            return Settings.canDrawOverlays(getContext());
        }
        return true;
    }

    private boolean hasNotificationPermission() {
        return NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
    }

    private boolean isIgnoringBatteryOptimizations() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true;
        PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
        if (pm == null) return false;
        return pm.isIgnoringBatteryOptimizations(getContext().getPackageName());
    }

    public void deliverBlockedAttempt(String packageName, long timestampMs) {
        if (packageName == null || packageName.isEmpty()) return;
        pendingBlockedPackage = packageName;
        pendingBlockedTs = timestampMs;

        JSObject payload = new JSObject();
        payload.put("packageName", packageName);
        payload.put("timestampMs", timestampMs);
        notifyListeners("blockerAttempt", payload, true);
    }

    @PluginMethod
    public void getPendingBlockedAttempt(PluginCall call) {
        JSObject result = new JSObject();
        if (pendingBlockedPackage != null && !pendingBlockedPackage.isEmpty()) {
            result.put("packageName", pendingBlockedPackage);
            result.put("timestampMs", pendingBlockedTs);
            pendingBlockedPackage = null;
            pendingBlockedTs = 0L;
        } else {
            result.put("packageName", (String) null);
        }
        call.resolve(result);
    }

    @PluginMethod
    public void getMonitorStatus(PluginCall call) {
        android.content.SharedPreferences prefs = getContext().getSharedPreferences(
            BlockerMonitorService.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        boolean monitorEnabled = prefs.getBoolean(BlockerMonitorService.KEY_MONITOR_ENABLED, false);
        long lastBeat = BlockerMonitorService.lastHeartbeatMs;
        boolean freshHeartbeat = lastBeat > 0 && (System.currentTimeMillis() - lastBeat) < 15_000L;

        JSObject result = new JSObject();
        result.put("serviceRunning", BlockerMonitorService.isRunning);
        result.put("freshHeartbeat", freshHeartbeat);
        result.put("lastHeartbeatMs", lastBeat);
        result.put("monitorEnabled", monitorEnabled);
        result.put("usageGranted", hasUsageStatsPermission());
        result.put("overlayGranted", hasOverlayPermission());
        result.put("notificationsGranted", hasNotificationPermission());
        result.put("batteryUnrestricted", isIgnoringBatteryOptimizations());
        result.put("manufacturer", Build.MANUFACTURER != null ? Build.MANUFACTURER : "unknown");
        result.put("model", Build.MODEL != null ? Build.MODEL : "unknown");
        result.put("sdkInt", Build.VERSION.SDK_INT);
        call.resolve(result);
    }

    @PluginMethod
    public void checkPermissions(PluginCall call) {
        JSObject result = new JSObject();
        result.put("usageAccess", hasUsageStatsPermission() ? "granted" : "required");
        result.put("overlay", hasOverlayPermission() ? "granted" : "required");
        result.put("notifications", hasNotificationPermission() ? "granted" : "required");
        result.put("installedApps", "granted");
        result.put("backgroundOperation", isIgnoringBatteryOptimizations() ? "granted" : "not_requested");
        call.resolve(result);
    }

    @PluginMethod
    public void requestUsageAccess(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject result = new JSObject();
            result.put("opened", true);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Could not open Usage Access settings.", e);
        }
    }

    @PluginMethod
    public void requestOverlayPermission(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Intent intent = new Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getContext().getPackageName())
                );
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
            }
            JSObject result = new JSObject();
            result.put("opened", true);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Could not open Overlay settings.", e);
        }
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        try {
            Intent intent;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                intent.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
            } else {
                intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                intent.setData(Uri.parse("package:" + getContext().getPackageName()));
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject result = new JSObject();
            result.put("opened", true);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Could not open notification settings.", e);
        }
    }

    @PluginMethod
    public void requestBatteryOptimization(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                intent.setData(Uri.parse("package:" + getContext().getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try {
                    getContext().startActivity(intent);
                } catch (Exception fallbackIgnored) {
                    Intent listIntent = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                    listIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(listIntent);
                }
            }
            JSObject result = new JSObject();
            result.put("opened", true);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Could not open battery optimization settings.", e);
        }
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            intent.setData(Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject result = new JSObject();
            result.put("opened", true);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Could not open App settings.", e);
        }
    }

    @PluginMethod
    public void updateBlockerMonitor(PluginCall call) {
        try {
            boolean active = Boolean.TRUE.equals(call.getBoolean("active", false));
            JSArray rawPackages = call.getArray("blockedPackages");
            ArrayList<String> packages = new ArrayList<>();
            if (rawPackages != null) {
                for (int i = 0; i < rawPackages.length(); i++) {
                    String pkg = rawPackages.getString(i);
                    if (pkg != null && !pkg.trim().isEmpty()) {
                        packages.add(pkg.trim().toLowerCase());
                    }
                }
            }

            Context context = getContext();
            JSObject result = new JSObject();

            if (!active || packages.isEmpty() || !hasUsageStatsPermission()) {
                Intent stopIntent = new Intent(context, BlockerMonitorService.class);
                stopIntent.setAction(BlockerMonitorService.ACTION_STOP);
                context.stopService(stopIntent);
                result.put("running", false);
                call.resolve(result);
                return;
            }

            Intent startIntent = new Intent(context, BlockerMonitorService.class);
            startIntent.setAction(BlockerMonitorService.ACTION_START_OR_UPDATE);
            startIntent.putStringArrayListExtra(BlockerMonitorService.EXTRA_BLOCKED_PACKAGES, packages);
            ContextCompat.startForegroundService(context, startIntent);
            result.put("running", true);
            call.resolve(result);
        } catch (Exception e) {
            JSObject result = new JSObject();
            result.put("running", false);
            result.put("error", e.getMessage());
            call.resolve(result);
        }
    }

    @PluginMethod
    public void getInstalledApps(PluginCall call) {
        try {
            Context context = getContext();
            PackageManager pm = context.getPackageManager();
            String selfPkg = context.getPackageName();

            Intent mainIntent = new Intent(Intent.ACTION_MAIN, null);
            mainIntent.addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> resolved = pm.queryIntentActivities(mainIntent, 0);

            Set<String> seen = new HashSet<>();
            JSArray apps = new JSArray();

            for (ResolveInfo info : resolved) {
                if (info.activityInfo == null) continue;
                String pkg = info.activityInfo.packageName;
                if (pkg == null || pkg.equals(selfPkg) || seen.contains(pkg)) continue;
                seen.add(pkg);

                CharSequence labelSeq = info.loadLabel(pm);
                String label = labelSeq != null ? labelSeq.toString().trim() : pkg;
                if (label.isEmpty()) label = pkg;

                JSObject app = new JSObject();
                app.put("packageName", pkg);
                app.put("name", label);
                try {
                    ApplicationInfo appInfo = pm.getApplicationInfo(pkg, 0);
                    app.put("isSystemApp", (appInfo.flags & ApplicationInfo.FLAG_SYSTEM) != 0);
                } catch (Exception ignored) {
                    app.put("isSystemApp", false);
                }
                String iconDataUrl = drawableToDataUrl(info.loadIcon(pm));
                if (iconDataUrl != null) {
                    app.put("iconDataUrl", iconDataUrl);
                }
                apps.put(app);
            }

            JSObject result = new JSObject();
            result.put("apps", apps);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Failed to scan installed apps.", e);
        }
    }

    private String drawableToDataUrl(Drawable drawable) {
        if (drawable == null) return null;
        try {
            final int size = 72;
            Bitmap bitmap;
            if (drawable instanceof BitmapDrawable && ((BitmapDrawable) drawable).getBitmap() != null) {
                Bitmap src = ((BitmapDrawable) drawable).getBitmap();
                bitmap = Bitmap.createScaledBitmap(src, size, size, true);
            } else {
                bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
                Canvas canvas = new Canvas(bitmap);
                drawable.setBounds(0, 0, size, size);
                drawable.draw(canvas);
            }
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            bitmap.compress(Bitmap.CompressFormat.PNG, 90, out);
            byte[] bytes = out.toByteArray();
            if (bytes.length == 0 || bytes.length > 40_000) return null;
            return "data:image/png;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP);
        } catch (Exception ignored) {
            return null;
        }
    }

    @PluginMethod
    public void getUsageStats(PluginCall call) {
        if (!hasUsageStatsPermission()) {
            JSObject result = new JSObject();
            result.put("complete", false);
            result.put("entries", new JSArray());
            call.resolve(result);
            return;
        }

        try {
            int daysBack = call.getInt("daysBack", 7);
            Context context = getContext();
            UsageStatsManager usm = (UsageStatsManager) context.getSystemService(Context.USAGE_STATS_SERVICE);
            if (usm == null) {
                JSObject result = new JSObject();
                result.put("complete", false);
                result.put("entries", new JSArray());
                call.resolve(result);
                return;
            }

            Calendar cal = Calendar.getInstance();
            long endMs = cal.getTimeInMillis();
            cal.add(Calendar.DAY_OF_YEAR, -Math.max(1, Math.min(31, daysBack)));
            long startMs = cal.getTimeInMillis();

            List<UsageStats> stats = usm.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, startMs, endMs);
            JSArray entries = new JSArray();
            if (stats != null) {
                PackageManager pm = context.getPackageManager();
                for (UsageStats stat : stats) {
                    long fgMs = stat.getTotalTimeInForeground();
                    if (fgMs <= 0) continue;
                    String pkg = stat.getPackageName();
                    if (pkg.equals(context.getPackageName())) continue;

                    String label = pkg;
                    try {
                        label = pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString();
                    } catch (Exception ignored) {}

                    JSObject entry = new JSObject();
                    entry.put("packageName", pkg);
                    entry.put("appName", label);
                    entry.put("foregroundMs", fgMs);
                    entry.put("lastTimeUsedMs", stat.getLastTimeUsed());
                    entries.put(entry);
                }
            }

            JSObject result = new JSObject();
            result.put("complete", true);
            result.put("entries", entries);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Failed to read usage statistics.", e);
        }
    }

    @PluginMethod
    public void getForegroundApp(PluginCall call) {
        if (!hasUsageStatsPermission()) {
            JSObject result = new JSObject();
            result.put("packageName", null);
            result.put("granted", false);
            call.resolve(result);
            return;
        }

        try {
            UsageStatsManager usm = (UsageStatsManager) getContext().getSystemService(Context.USAGE_STATS_SERVICE);
            long endMs = System.currentTimeMillis();
            long startMs = endMs - 15_000;
            UsageEvents events = usm != null ? usm.queryEvents(startMs, endMs) : null;
            String latestPkg = null;
            long latestTs = 0;

            if (events != null) {
                UsageEvents.Event event = new UsageEvents.Event();
                while (events.hasNextEvent()) {
                    events.getNextEvent(event);
                    int type = event.getEventType();
                    if (type == UsageEvents.Event.MOVE_TO_FOREGROUND || type == UsageEvents.Event.ACTIVITY_RESUMED) {
                        if (event.getTimeStamp() >= latestTs) {
                            latestTs = event.getTimeStamp();
                            latestPkg = event.getPackageName();
                        }
                    }
                }
            }

            JSObject result = new JSObject();
            result.put("packageName", latestPkg);
            result.put("timestampMs", latestTs);
            result.put("granted", true);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Failed to inspect foreground app.", e);
        }
    }

    @PluginMethod
    public void launchApp(PluginCall call) {
        String pkg = call.getString("packageName", "");
        if (pkg == null || pkg.isEmpty()) {
            call.reject("Package name is required.");
            return;
        }
        Intent launch = getContext().getPackageManager().getLaunchIntentForPackage(pkg);
        if (launch == null) {
            call.reject("Application cannot be launched or is not installed.");
            return;
        }
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(launch);
        JSObject result = new JSObject();
        result.put("ok", true);
        call.resolve(result);
    }
}
