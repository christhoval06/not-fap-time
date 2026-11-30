package com.notfaptime

import android.content.Context
import android.graphics.Color
import android.view.LayoutInflater
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.TextView

internal class AppSwitcherCover(context: Context) : FrameLayout(context) {
  init {
    visibility = INVISIBLE
    setBackgroundResource(R.color.splash_background)
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
    LayoutInflater.from(context).inflate(R.layout.app_switcher_cover, this)
  }

  private val icon = findViewById<ImageView>(R.id.app_switcher_icon)
  private val title = findViewById<TextView>(R.id.app_switcher_title)
  private val status = findViewById<TextView>(R.id.app_switcher_status)
  private val message = findViewById<TextView>(R.id.app_switcher_message)

  fun render(appearance: Appearance) {
    val accent = Color.parseColor(appearance.accent)
    setBackgroundColor(Color.parseColor(appearance.background))
    icon.setColorFilter(accent)
    title.text = appearance.title
    title.setTextColor(Color.parseColor(appearance.primaryText))
    status.text = appearance.status
    status.setTextColor(accent)
    message.text = appearance.message
    message.setTextColor(Color.parseColor(appearance.secondaryText))
  }

  data class Appearance(
      val title: String,
      val status: String,
      val message: String,
      val background: String,
      val accent: String,
      val primaryText: String,
      val secondaryText: String,
  )
}
