package com.notfaptime.nativemodules

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.SoundPool
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.notfaptime.R

/**
 * Short UI sounds through SoundPool. Like iOS's silent switch, nothing plays
 * while the phone is on silent or vibrate.
 */
class SoundEffectsModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private val pool: SoundPool = SoundPool.Builder()
        .setMaxStreams(2)
        .setAudioAttributes(
            AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build(),
        )
        .build()

    private val sounds: Map<String, Int> = mapOf(
        "check_in" to pool.load(reactContext, R.raw.check_in, 1),
        "slip" to pool.load(reactContext, R.raw.slip, 1),
        "reminder" to pool.load(reactContext, R.raw.reminder, 1),
    )

    override fun getName(): String = "SoundEffectsModule"

    @ReactMethod
    fun play(name: String) {
        val audio = reactContext.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
        if (audio != null && audio.ringerMode != AudioManager.RINGER_MODE_NORMAL) return
        val id = sounds[name] ?: return
        pool.play(id, 1f, 1f, 1, 0, 1f)
    }

    override fun invalidate() {
        pool.release()
        super.invalidate()
    }
}
