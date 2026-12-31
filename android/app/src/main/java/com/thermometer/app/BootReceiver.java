package com.thermometer.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import androidx.core.content.ContextCompat;

import java.util.ArrayList;
import java.util.Set;

/**
 * Restores BlockerMonitorService after device reboot or app update when
 * monitoring was previously active and Usage Access is still granted.
 */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action) &&
            !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            return;
        }

        SharedPreferences prefs = context.getSharedPreferences(
            BlockerMonitorService.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        boolean enabled = prefs.getBoolean(BlockerMonitorService.KEY_MONITOR_ENABLED, false);
        if (!enabled || !BlockerMonitorService.hasUsageStatsPermission(context)) {
            return;
        }

        Set<String> stored = prefs.getStringSet(BlockerMonitorService.KEY_BLOCKED_PACKAGES, null);
        if (stored == null || stored.isEmpty()) {
            return;
        }

        try {
            Intent start = new Intent(context, BlockerMonitorService.class);
            start.setAction(BlockerMonitorService.ACTION_START_OR_UPDATE);
            start.putStringArrayListExtra(
                BlockerMonitorService.EXTRA_BLOCKED_PACKAGES,
                new ArrayList<>(stored)
            );
            ContextCompat.startForegroundService(context, start);
        } catch (Exception ignored) {
            // Android 12+ OEM background launch restrictions may block auto-restart until app opens.
        }
    }
}
