package com.thermometer.app;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginHandle;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(DistractionBlockerPlugin.class);
        super.onCreate(savedInstanceState);
        forwardBlockedIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        forwardBlockedIntent(intent);
    }

    private void forwardBlockedIntent(Intent intent) {
        if (intent == null || getBridge() == null) return;
        String pkg = intent.getStringExtra(BlockerMonitorService.EXTRA_BLOCKED_PACKAGE);
        if (pkg == null || pkg.isEmpty()) return;
        long ts = intent.getLongExtra(BlockerMonitorService.EXTRA_TRIGGER_TIMESTAMP, System.currentTimeMillis());

        PluginHandle handle = getBridge().getPlugin("DistractionBlocker");
        if (handle == null) return;
        Plugin instance = handle.getInstance();
        if (instance instanceof DistractionBlockerPlugin) {
            ((DistractionBlockerPlugin) instance).deliverBlockedAttempt(pkg, ts);
        }
    }
}
