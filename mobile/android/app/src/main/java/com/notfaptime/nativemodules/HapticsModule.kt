package com.notfaptime.nativemodules

import android.os.Build
import android.view.HapticFeedbackConstants
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil

/**
 * Haptics through View.performHapticFeedback: needs no VIBRATE permission and
 * respects the user's system "Touch feedback" setting.
 */
class HapticsModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "HapticsModule"

    @ReactMethod
    fun impact(style: String) {
        perform(
            when (style) {
                "medium", "rigid" -> HapticFeedbackConstants.CONTEXT_CLICK
                "heavy" -> HapticFeedbackConstants.LONG_PRESS
                else -> HapticFeedbackConstants.KEYBOARD_TAP
            },
        )
    }

    @ReactMethod
    fun notification(type: String) {
        val modern = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
        perform(
            when (type) {
                "error" -> if (modern) HapticFeedbackConstants.REJECT else HapticFeedbackConstants.LONG_PRESS
                "warning" -> HapticFeedbackConstants.LONG_PRESS
                else -> if (modern) HapticFeedbackConstants.CONFIRM else HapticFeedbackConstants.CONTEXT_CLICK
            },
        )
    }

    @ReactMethod
    fun selection() {
        perform(HapticFeedbackConstants.CLOCK_TICK)
    }

    private fun perform(constant: Int) {
        val view = reactContext.currentActivity?.window?.decorView ?: return
        UiThreadUtil.runOnUiThread {
            view.performHapticFeedback(constant)
        }
    }
}
