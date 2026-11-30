# Not Fap Time

Not Fap Time is a privacy-first mobile app that helps men quit masturbation and build healthy habits. Users can log daily check-ins, review streak and reset history, and share progress through accountability groups and an opt-in leaderboard.

## Project layout

| Directory                      | Contents                                                               |
| ------------------------------ | ---------------------------------------------------------------------- |
| `mobile/`                      | React Native app in TypeScript with Swift and Kotlin native modules    |
| `server/`                      | Firebase Cloud Functions, Firestore security rules, and emulator tests |
| `landing-pages/landing-pages/` | React and Vite marketing site                                          |

See [AGENTS.md](AGENTS.md) for architecture, localization, theming, and privacy requirements, including on-device encryption for chat. See [DESIGN.md](DESIGN.md) for design guidance.

## Run the mobile app

Use Node.js 24 for local development. Install Xcode and Bundler for iOS, or Android Studio, the Android SDK, and a JDK for Android. If you need to supply Firebase configuration for your development project, place `GoogleService-Info.plist` in `mobile/ios/` and `google-services.json` in `mobile/android/app/`.

From the project root, install dependencies and start Metro.

```sh
cd mobile
npm ci
npm start
```

From `mobile/` in a second terminal, run the iOS app with the following commands.

```sh
bundle install
(cd ios && bundle exec pod install)
npm run ios
```

For Android, start an emulator or connect a device, then run `npm run android` from `mobile/`.

## Run the landing site

From the project root, start the Vite development server.

```sh
cd landing-pages/landing-pages
npm ci
npm run dev
```

## Run checks

Run these commands from the project root. The Firestore rules tests require the Firebase CLI and Java 21 for the emulator. The test script starts the emulator with the `demo-notfap` project ID.

```sh
npm --prefix mobile run typecheck
npm --prefix mobile run lint
npm --prefix mobile test -- --runInBand

npm --prefix server/functions ci
npm --prefix server/functions run lint
npm --prefix server/functions run build
npm --prefix server/rules-tests ci
npm --prefix server/rules-tests test

npm --prefix landing-pages/landing-pages run lint
npm --prefix landing-pages/landing-pages run build
```
