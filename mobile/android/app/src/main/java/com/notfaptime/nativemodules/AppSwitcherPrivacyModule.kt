package com.notfaptime.nativemodules

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil
import com.notfaptime.AppSwitcherCover
import com.notfaptime.MainActivity

class AppSwitcherPrivacyModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "AppSwitcherPrivacy"

    @ReactMethod
    fun setEnabled(enabled: Boolean) {
        UiThreadUtil.runOnUiThread {
            MainActivity.updateAppSwitcherPrivacy(reactContext.currentActivity as? MainActivity, enabled)
        }
    }

    @ReactMethod
    fun setAppearance(
        title: String,
        status: String,
        message: String,
        background: String,
        accent: String,
        primaryText: String,
        secondaryText: String,
    ) {
        UiThreadUtil.runOnUiThread {
            MainActivity.updateAppSwitcherAppearance(
                reactContext.currentActivity as? MainActivity,
                AppSwitcherCover.Appearance(
                    title, status, message, background, accent, primaryText, secondaryText,
                ),
            )
        }
    }
}
