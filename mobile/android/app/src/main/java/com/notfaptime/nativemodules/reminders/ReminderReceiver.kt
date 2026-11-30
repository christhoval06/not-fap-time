package com.notfaptime.nativemodules.reminders

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Fires when a reminder alarm goes off and posts the notification. */
class ReminderReceiver : BroadcastReceiver() {
    companion object {
        const val ACTION_FIRE = "com.notfaptime.reminders.FIRE"
        const val EXTRA_ID = "id"
    }

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != ACTION_FIRE) return
        val id = intent.getStringExtra(EXTRA_ID) ?: return
        val item = ReminderStore.load(context).firstOrNull { it.id == id } ?: return
        ReminderStore.remove(context, id)
        ReminderNotifier.post(context, item)
    }
}
