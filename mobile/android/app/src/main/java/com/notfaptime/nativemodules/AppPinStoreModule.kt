package com.notfaptime.nativemodules

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import com.facebook.react.bridge.Dynamic
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableType
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

class AppPinStoreModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private val prefs by lazy {
    reactContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
  }

  override fun getName() = "AppPinStore"

  @ReactMethod
  fun getPin(promise: Promise) {
    val stored = try {
      prefs.getString(PIN_PREF, null)
    } catch (e: Exception) {
      promise.reject("PIN_STORE_ERROR", "Could not read the app PIN")
      return
    }

    promise.resolve(stored?.let { decryptPin(it) })
  }

  @ReactMethod
  fun setPin(value: Dynamic?, promise: Promise) {
    val pin = if (value?.type == ReadableType.String) value.asString() else null
    if (pin == null || !PIN_PATTERN.matches(pin)) {
      promise.reject("PIN_INVALID", "The app PIN must be four ASCII digits")
      return
    }

    try {
      synchronized(writeLock) {
        val key = getOrCreateKey()
        val cipher = Cipher.getInstance(TRANSFORMATION)
        cipher.init(Cipher.ENCRYPT_MODE, key)
        val ciphertext = cipher.doFinal(pin.toByteArray(Charsets.UTF_8))
        val stored = Base64.encodeToString(cipher.iv + ciphertext, Base64.NO_WRAP)
        check(prefs.edit().putString(PIN_PREF, stored).commit())
      }
    } catch (e: Exception) {
      promise.reject("PIN_STORE_ERROR", "Could not save the app PIN")
      return
    }
    promise.resolve(null)
  }

  private fun decryptPin(stored: String): String? {
    try {
      val key = keyStore().getKey(KEY_ALIAS, null) as? SecretKey ?: return null
      val combined = Base64.decode(stored, Base64.NO_WRAP)
      val cipher = Cipher.getInstance(TRANSFORMATION)
      cipher.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(TAG_BITS, combined, 0, IV_BYTES))
      val plaintext = cipher.doFinal(combined, IV_BYTES, combined.size - IV_BYTES)
      return plaintext.toString(Charsets.UTF_8).takeIf { PIN_PATTERN.matches(it) }
    } catch (e: Exception) {
      return null
    }
  }

  private fun getOrCreateKey(): SecretKey {
    // Keystore-held key (TEE/StrongBox when the device has one; emulators fall back to software).
    return (keyStore().getKey(KEY_ALIAS, null) as? SecretKey) ?: generateKey()
  }

  private fun generateKey(): SecretKey {
    val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, ANDROID_KEYSTORE)
    generator.init(
      KeyGenParameterSpec.Builder(
        KEY_ALIAS,
        KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT,
      )
        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
        .setKeySize(256)
        .setUserAuthenticationRequired(false)
        .build(),
    )
    return generator.generateKey()
  }

  private fun keyStore(): KeyStore =
    KeyStore.getInstance(ANDROID_KEYSTORE).apply { load(null) }

  companion object {
    private const val ANDROID_KEYSTORE = "AndroidKeyStore"
    private const val KEY_ALIAS = "notfap_applock_v1"
    private const val PREFS_NAME = "notfap_applock"
    private const val PIN_PREF = "app_pin_v1"
    private const val TRANSFORMATION = "AES/GCM/NoPadding"
    private const val IV_BYTES = 12
    private const val TAG_BITS = 128
    private val PIN_PATTERN = Regex("[0-9]{4}")
    private val writeLock = Any()
  }
}
