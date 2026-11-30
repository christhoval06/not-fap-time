package com.notfaptime.nativemodules

import android.app.NotificationManager
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import android.os.Build
import android.os.Handler
import android.os.Looper
import androidx.core.app.NotificationManagerCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.notfaptime.nativemodules.reminders.ReminderNotifier
import com.notfaptime.nativemodules.reminders.ReminderStore
import com.notfaptime.nativemodules.reminders.StoredReminder

/**
 * Device-local reminders via AlarmManager. Nothing is sent to a server.
 * The POST_NOTIFICATIONS runtime prompt (Android 13+) is shown from JS with
 * PermissionsAndroid; this module only reports the resulting state.
 */
class LocalNotificationsModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "LocalNotificationsModule"

    @ReactMethod
    fun getPermissionStatus(promise: Promise) {
        val enabled = NotificationManagerCompat.from(reactContext).areNotificationsEnabled()
        promise.resolve(if (enabled) "granted" else "denied")
    }

    @ReactMethod
    fun requestPermission(promise: Promise) {
        promise.resolve(NotificationManagerCompat.from(reactContext).areNotificationsEnabled())
    }

    @ReactMethod
    fun replaceAll(group: String, channels: ReadableMap, items: ReadableArray, promise: Promise) {
        try {
            val context = reactContext.applicationContext
            saveChannels(channels)

            val manager = NotificationManagerCompat.from(context)
            val previous = ReminderStore.load(context)
            previous.filter { it.group == group }.forEach {
                ReminderStore.disarm(context, it.id)
            }
            // Also clear reminders already showing in the shade (e.g. once the user checks in).
            manager.activeNotifications
                .filter { it.notification.group == group }
                .forEach { manager.cancel(it.id) }

            val next = (0 until items.size()).mapNotNull { index ->
                items.getMap(index)?.let { toReminder(it, group) }
            }
            ReminderStore.save(context, previous.filterNot { it.group == group } + next)
            next.forEach { ReminderStore.arm(context, it) }
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("E_SCHEDULE", e.message, e)
        }
    }

    /**
     * Posts one sample reminder after a short in-process delay. Inexact alarms can
     * lag by minutes, which would make a test useless, so this skips AlarmManager.
     */
    @ReactMethod
    fun showTest(group: String, channels: ReadableMap, item: ReadableMap, promise: Promise) {
        val reminder = toReminder(item, group)
        if (reminder == null) {
            promise.reject("E_SCHEDULE", "Invalid test notification")
            return
        }
        saveChannels(channels)
        val context = reactContext.applicationContext
        val soundDisabled = if (reminder.sound && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = context.getSystemService(NotificationManager::class.java)
                ?.getNotificationChannel(ReminderStore.CHANNEL_SOUND)
            channel != null &&
                (channel.sound == null || channel.importance < NotificationManager.IMPORTANCE_DEFAULT)
        } else {
            false
        }
        val delay = (reminder.fireAt - System.currentTimeMillis()).coerceIn(0L, 60_000L)
        Handler(Looper.getMainLooper()).postDelayed({ ReminderNotifier.post(context, reminder) }, delay)
        promise.resolve(if (soundDisabled) "soundDisabled" else "sent")
    }

    /** Whether reminders can fire at the exact minute (Android 12+ "Alarms & reminders" access). */
    @ReactMethod
    fun canScheduleExactAlarms(promise: Promise) {
        promise.resolve(ReminderStore.canScheduleExact(reactContext.applicationContext))
    }

    /** Opens the system "Alarms & reminders" page for this app. */
    @ReactMethod
    fun openExactAlarmSettings(promise: Promise) {
        try {
            val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM)
                    .setData(Uri.parse("package:${reactContext.packageName}"))
            } else {
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
                    .setData(Uri.parse("package:${reactContext.packageName}"))
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            reactContext.startActivity(intent)
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("E_SETTINGS", e.message, e)
        }
    }

    private fun saveChannels(channels: ReadableMap) {
        val context = reactContext.applicationContext
        ReminderStore.saveChannelNames(
            context,
            channels.getString("sound") ?: "Reminders",
            channels.getString("silent") ?: "Reminders (silent)",
        )
        ReminderStore.ensureChannels(context)
    }

    private fun toReminder(map: ReadableMap, group: String): StoredReminder? {
        val id = map.getString("id") ?: return null
        return StoredReminder(
            id = id,
            fireAt = map.getDouble("fireAt").toLong(),
            title = map.getString("title") ?: "",
            body = map.getString("body") ?: "",
            group = group,
            sound = if (map.hasKey("sound")) map.getBoolean("sound") else true,
        )
    }
}
