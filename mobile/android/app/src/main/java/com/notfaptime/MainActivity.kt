package com.notfaptime

import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.WindowManager
import android.widget.FrameLayout
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {
  private lateinit var appSwitcherCover: AppSwitcherCover

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    appSwitcherCover = AppSwitcherCover(this)
    appSwitcherAppearance?.let(appSwitcherCover::render)
    findViewById<FrameLayout>(android.R.id.content).addView(appSwitcherCover, MATCH_PARENT, MATCH_PARENT)
    applyAppSwitcherPrivacy(appSwitcherPrivacyEnabled)
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    updateAppSwitcherCover(hasFocus)
  }

  private fun applyAppSwitcherPrivacy(enabled: Boolean) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      setRecentsScreenshotEnabled(!enabled)
    } else {
      window.setFlags(
          if (enabled) WindowManager.LayoutParams.FLAG_SECURE else 0,
          WindowManager.LayoutParams.FLAG_SECURE,
      )
    }
    updateAppSwitcherCover(hasWindowFocus())
  }

  private fun updateAppSwitcherCover(hasFocus: Boolean) {
    // Android can show the live window in Recents before pausing this activity.
    appSwitcherCover.visibility =
        if (appSwitcherPrivacyEnabled && !hasFocus) View.VISIBLE else View.INVISIBLE
  }

  companion object {
    // Match the JS default until preferences load and keep the current value across recreation.
    private var appSwitcherPrivacyEnabled = true
    private var appSwitcherAppearance: AppSwitcherCover.Appearance? = null

    internal fun updateAppSwitcherPrivacy(activity: MainActivity?, enabled: Boolean) {
      appSwitcherPrivacyEnabled = enabled
      activity?.applyAppSwitcherPrivacy(enabled)
    }

    internal fun updateAppSwitcherAppearance(
        activity: MainActivity?,
        appearance: AppSwitcherCover.Appearance,
    ) {
      appSwitcherAppearance = appearance
      activity?.appSwitcherCover?.render(appearance)
    }
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "NotFapTime"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
