# Not Fap Time for iOS and Android

Not Fap Time is a privacy-first habit recovery and accountability app. The mobile app uses React Native and TypeScript, with Swift and Kotlin modules for platform features.

## Local setup

Run the commands below from `mobile/`. Use Node.js 24 and npm.

- **iOS:** Install Xcode and an iOS simulator on macOS. Use Ruby and Bundler to install CocoaPods from the project’s Gemfile.
- **Android:** Install Android Studio, a JDK, and Android SDK Platform 37. Gradle uses Build Tools 37.0.0 and NDK 28.2.13676358. Set up an emulator or connect a device with USB debugging enabled.

Both apps use the identifier `dev.christhoval.apps.notfap`. If you’re connecting to a development Firebase project, register each platform with that identifier and place its configuration file here.

| Platform | File relative to `mobile/`         |
| -------- | ---------------------------------- |
| iOS      | `ios/GoogleService-Info.plist`     |
| Android  | `android/app/google-services.json` |

Install the JavaScript dependencies and leave Metro running in its own terminal.

```sh
npm ci
npm start
```

### iOS

From a second terminal, install the native dependencies and launch the app.

```sh
bundle install
(cd ios && bundle exec pod install)
npm run ios
```

Run the CocoaPods command again after changing native dependencies. To build from Xcode, open `ios/NotFapTime.xcworkspace` and select the `NotFapTime` scheme.

### Android

Start your emulator or connect your device, then run this command in a second terminal.

```sh
npm run android
```

## Checks

```sh
npm run typecheck
npm run lint
npm test -- --runInBand
```

You can also run the mobile checks together with `make verify`.

## Android release builds

Set the following Gradle properties in `~/.gradle/gradle.properties`. Keep the upload keystore and its credentials outside version control.

- `NOFAP_UPLOAD_STORE_FILE`
- `NOFAP_UPLOAD_STORE_PASSWORD`
- `NOFAP_UPLOAD_KEY_ALIAS`
- `NOFAP_UPLOAD_KEY_PASSWORD`

After configuring signing, choose the Make target for the artifact you need.

| Command            | Result                                             |
| ------------------ | -------------------------------------------------- |
| `make apk`         | Signed APK for direct installation                 |
| `make apk-arm64`   | Smaller signed APK for ARM64 Android devices       |
| `make aab`         | Signed Android App Bundle for Google Play          |
| `make release`     | Both signed artifacts                              |
| `make install-apk` | Signed APK installed on a connected Android device |

The Makefile writes artifacts to `dist/` and includes the Android version name and version code in each filename. The ARM64 APK adds `-arm64-v8a` to the filename. Google Play uses the app bundle to deliver APKs tailored to each device.

## Source layout

- `src/features/` contains feature-specific domain, data, and presentation code.
- `src/core/` contains shared UI, themes, translations, and platform interfaces.
- `src/configs/` contains app configuration and dependency wiring.
- `ios/` and `android/` contain the native projects.

See [AGENTS.md](../AGENTS.md) for architecture and privacy requirements, and the [root README](../README.md) for backend and landing site commands.
