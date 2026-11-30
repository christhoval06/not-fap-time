package com.notfaptime.nativemodules.reminders

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import com.notfaptime.R
import org.json.JSONArray
import org.json.JSONObject

data class StoredReminder(
    val id: String,
    val fireAt: Long,
    val title: String,
    val body: String,
    val group: String,
    val sound: Boolean = true,
)

/**
 * Keeps the queued reminders in app-private SharedPreferences so they can be
 * cancelled later and re-armed after a reboot (AlarmManager forgets alarms).
 * Only neutral notification copy and timestamps are stored.
 */
object ReminderStore {
    // A channel's sound and importance are fixed once created (and survive delete +
    // recreate under the same id), so any change to them needs a new channel id.
    // Sound on/off are two channels for the same reason.
    const val CHANNEL_SOUND = "checkin_reminders_sound_v2"
    const val CHANNEL_SILENT = "checkin_reminders_silent_v2"
    private val LEGACY_CHANNELS = listOf(
        "checkin_reminders",
        "checkin_reminders_sound",
        "checkin_reminders_silent",
    )
    private const val PREFS = "notfap_local_reminders"
    private const val KEY_ITEMS = "items"
    private const val KEY_CHANNEL_NAME = "channel_name"
    private const val KEY_SILENT_CHANNEL_NAME = "silent_channel_name"

    fun channelFor(sound: Boolean) = if (sound) CHANNEL_SOUND else CHANNEL_SILENT

    fun soundUri(context: Context): Uri =
        Uri.parse("android.resource://${context.packageName}/${R.raw.reminder}")

    fun load(context: Context): List<StoredReminder> {
        val raw = prefs(context).getString(KEY_ITEMS, null) ?: return emptyList()
        return try {
            val array = JSONArray(raw)
            (0 until array.length()).map { index ->
                val o = array.getJSONObject(index)
                StoredReminder(
                    o.getString("id"),
                    o.getLong("fireAt"),
                    o.getString("title"),
                    o.getString("body"),
                    o.getString("group"),
                    o.optBoolean("sound", true),
                )
            }
        } catch (e: Exception) {
            emptyList()
        }
    }

    fun save(context: Context, items: List<StoredReminder>) {
        val array = JSONArray()
        items.forEach {
            array.put(
                JSONObject()
                    .put("id", it.id)
                    .put("fireAt", it.fireAt)
                    .put("title", it.title)
                    .put("body", it.body)
                    .put("group", it.group)
                    .put("sound", it.sound),
            )
        }
        prefs(context).edit().putString(KEY_ITEMS, array.toString()).apply()
    }

    fun remove(context: Context, id: String) {
        save(context, load(context).filterNot { it.id == id })
    }

    fun saveChannelNames(context: Context, soundName: String, silentName: String) {
        prefs(context).edit()
            .putString(KEY_CHANNEL_NAME, soundName)
            .putString(KEY_SILENT_CHANNEL_NAME, silentName)
            .apply()
    }

    fun ensureChannels(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val prefs = prefs(context)
        val manager = context.getSystemService(NotificationManager::class.java) ?: return
        LEGACY_CHANNELS.forEach { manager.deleteNotificationChannel(it) }
        // createNotificationChannel is idempotent and updates the name on language change.
        manager.createNotificationChannel(
            NotificationChannel(
                CHANNEL_SOUND,
                prefs.getString(KEY_CHANNEL_NAME, null) ?: "Reminders",
                // High: plays the sound and shows a heads-up banner.
                NotificationManager.IMPORTANCE_HIGH,
            ).apply {
                setSound(
                    soundUri(context),
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build(),
                )
            },
        )
        manager.createNotificationChannel(
            NotificationChannel(
                CHANNEL_SILENT,
                prefs.getString(KEY_SILENT_CHANNEL_NAME, null) ?: "Reminders (silent)",
                NotificationManager.IMPORTANCE_HIGH,
            ).apply {
                setSound(null, null)
                enableVibration(false)
            },
        )
    }

    /** Android 12+ needs the "Alarms & reminders" special access for exact alarms. */
    fun canScheduleExact(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true
        val alarmManager = context.getSystemService(AlarmManager::class.java) ?: return false
        return alarmManager.canScheduleExactAlarms()
    }

    /**
     * Exact when allowed, so the reminder lands at the minute the user picked.
     * Otherwise inexact: the system may batch it and deliver it late, but it
     * still fires, including in Doze.
     */
    fun arm(context: Context, item: StoredReminder) {
        val alarmManager = context.getSystemService(AlarmManager::class.java) ?: return
        val operation = pendingIntent(context, item.id)
        try {
            if (canScheduleExact(context)) {
                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, item.fireAt, operation)
                return
            }
        } catch (e: SecurityException) {
            // Access revoked between the check and the call; fall through to inexact.
        }
        alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, item.fireAt, operation)
    }

    fun disarm(context: Context, id: String) {
        val alarmManager = context.getSystemService(AlarmManager::class.java) ?: return
        alarmManager.cancel(pendingIntent(context, id))
    }

    fun notificationId(id: String): Int = id.hashCode()

    private fun pendingIntent(context: Context, id: String): PendingIntent {
        val intent = Intent(context, ReminderReceiver::class.java)
            .setAction(ReminderReceiver.ACTION_FIRE)
            .putExtra(ReminderReceiver.EXTRA_ID, id)
        return PendingIntent.getBroadcast(
            context,
            notificationId(id),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }

    private fun prefs(context: Context) =
        context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
}
