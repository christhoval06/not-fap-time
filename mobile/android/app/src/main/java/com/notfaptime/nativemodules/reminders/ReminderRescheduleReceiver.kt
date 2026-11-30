package com.notfaptime.nativemodules.reminders

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Re-arms queued reminders after a reboot or app update, which clear all alarms. */
class ReminderRescheduleReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED -> Unit
            else -> return
        }
        val now = System.currentTimeMillis()
        val (future, past) = ReminderStore.load(context).partition { it.fireAt > now }
        if (past.isNotEmpty()) ReminderStore.save(context, future)
        future.forEach { ReminderStore.arm(context, it) }
    }
}
