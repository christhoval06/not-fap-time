package com.notfaptime.nativemodules.reminders

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Re-arms queued reminders after a reboot or app update (which clear all alarms),
 * and when "Alarms & reminders" access is granted, so they switch to exact timing.
 */
class ReminderRescheduleReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            ACTION_EXACT_ALARM_PERMISSION_CHANGED -> Unit
            else -> return
        }
        val now = System.currentTimeMillis()
        val stored = ReminderStore.load(context)
        stored.forEach { ReminderStore.disarm(context, it.id) }
        val (future, past) = stored.partition { it.fireAt > now }
        if (past.isNotEmpty()) ReminderStore.save(context, future)
        future.forEach { ReminderStore.arm(context, it) }
    }

    private companion object {
        // AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED (API 31).
        const val ACTION_EXACT_ALARM_PERMISSION_CHANGED =
            "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED"
    }
}
