package com.notfaptime.nativemodules

import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil

class BiometricAuthModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "BiometricAuthModule"

    @ReactMethod
    fun isAvailable(promise: Promise) {
        val manager = BiometricManager.from(reactContext)
        val canAuth = manager.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG)
        promise.resolve(canAuth == BiometricManager.BIOMETRIC_SUCCESS)
    }

    @ReactMethod
    fun authenticate(reason: String, promise: Promise) {
        val activity = reactContext.currentActivity as? FragmentActivity
        if (activity == null) {
            promise.resolve(false)
            return
        }

        UiThreadUtil.runOnUiThread {
            val executor = ContextCompat.getMainExecutor(activity)
            val prompt = BiometricPrompt(
                activity,
                executor,
                object : BiometricPrompt.AuthenticationCallback() {
                    override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                        promise.resolve(true)
                    }

                    override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                        promise.resolve(false)
                    }

                    override fun onAuthenticationFailed() {
                        // Let user retry inside system prompt
                    }
                },
            )

            val promptInfo = BiometricPrompt.PromptInfo.Builder()
                .setTitle("Not Fap Time")
                .setSubtitle(reason)
                .setNegativeButtonText("Use PIN")
                .build()

            prompt.authenticate(promptInfo)
        }
    }
}
