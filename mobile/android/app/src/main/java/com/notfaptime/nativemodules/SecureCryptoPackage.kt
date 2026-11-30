package com.notfaptime.nativemodules

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class SecureCryptoPackage : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
        listOf(
            SecureCryptoModule(reactContext),
            AppPinStoreModule(reactContext),
            BiometricAuthModule(reactContext),
            HapticsModule(reactContext),
            LocalNotificationsModule(reactContext),
            SoundEffectsModule(reactContext),
            AppSwitcherPrivacyModule(reactContext)
        )

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
        emptyList()
}
