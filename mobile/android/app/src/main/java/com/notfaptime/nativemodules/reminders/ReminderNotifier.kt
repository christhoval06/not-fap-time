package com.notfaptime.nativemodules.reminders

import android.app.PendingIntent
import android.content.Context
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.notfaptime.R

/** Builds and posts a reminder notification. Shared by the alarm receiver and the test path. */
object ReminderNotifier {
    fun post(context: Context, item: StoredReminder) {
        val manager = NotificationManagerCompat.from(context)
        if (!manager.areNotificationsEnabled()) return
        ReminderStore.ensureChannels(context)

        val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
        val contentIntent = launch?.let {
            PendingIntent.getActivity(
                context,
                ReminderStore.notificationId(item.id),
                it,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
            )
        }

        val builder = NotificationCompat.Builder(context, ReminderStore.channelFor(item.sound))
            .setSmallIcon(R.drawable.ic_stat_reminder)
            .setContentTitle(item.title)
            .setContentText(item.body)
            .setAutoCancel(true)
            .setGroup(item.group)
            // Keep the lock screen discreet: show the title only.
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
        contentIntent?.let { builder.setContentIntent(it) }
        // Pre-Oreo has no channels: sound is set per notification.
        if (item.sound) builder.setSound(ReminderStore.soundUri(context)) else builder.setSilent(true)

        try {
            manager.notify(ReminderStore.notificationId(item.id), builder.build())
        } catch (e: SecurityException) {
            // Permission revoked between the check and the post; nothing to do.
        }
    }
}
