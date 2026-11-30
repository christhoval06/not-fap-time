# AGENTS.md — Not Fap Time

## 1. Project Overview
**Not Fap Time** is a privacy-first habit-recovery and accountability mobile application designed to help men quit masturbation and build healthy streaks.

### Core Features
- **Streak & Calendar:** Daily check-ins, relapse/reset tracking, milestone badges, and calendar history.
- **Leaderboard:** Opt-in, anonymized or pseudonymized streak rankings.
- **Groups & Accountability:** Community/accountability groups with shared progress.
- **E2E Encrypted Chat:** Group and 1:1 messaging where message payloads are encrypted end-to-end on-device.

---

## 2. Monorepo Structure
```text
.
├── mobile/          # React Native app (TypeScript + native Swift & Kotlin modules)
├── server/          # Firebase Cloud Functions, Firestore/Storage rules, indexes, backend scripts
└── landing-pages/   # Marketing, onboarding, privacy policy, and legal web pages
```

### Workspace Boundaries
- Do not import code directly across `mobile/`, `server/`, and `landing-pages/` unless via a designated shared types/contracts package (if introduced later).
- Keep Firebase SDK dependencies strictly isolated (see Section 4).

---

## 3. Tech Stack
- **Mobile (`mobile/`):** React Native, TypeScript, Native Modules in **Swift** (iOS) and **Kotlin** (Android).
- **Backend (`server/`):** Firebase (Auth, Firestore, Cloud Functions, FCM, App Check).
- **Landing Pages (`landing-pages/`):** Static/SSR web frontend (keep lightweight, accessible, and SEO-friendly).

---

## 4. Mobile Architecture & SOLID Principles
All code inside `mobile/src/` must follow **Clean Architecture** and **SOLID** principles.

### Directory Layout (`mobile/src/`)
```text
mobile/src/
├── configs/                 # App-wide configuration (env, feature flags, constants, DI container)
├── core/                    # Shared infrastructure (l10n, themes, errors, crypto interfaces, utils, UI primitives)
│   ├── theme/               # Custom theme tokens, palettes, typography, ThemeProvider
│   ├── l10n/                # Localization setup & translation files
│   ├── errors/              # Typed failure/exception classes
│   └── di/                  # Dependency Injection bindings (maps interfaces -> implementations)
└── features/                # Feature-sliced modules (streak, calendar, leaderboard, groups, chat, auth)
    └── <feature_name>/
        ├── domain/          # Pure business logic (NO React, NO Firebase, NO third-party SDKs)
        │   ├── entities/    # Core business objects
        │   ├── repository/  # Abstract repository interfaces
        │   └── usecases/    # Single-responsibility business actions (SOLID 'S')
        ├── data/            # Concrete implementations & external integrations
        │   ├── models/      # DTOs, Firestore/API mappers (model <-> entity)
        │   ├── datasources/ # Abstract & Firebase-specific data sources
        │   └── repository/  # Concrete implementations of domain repositories
        └── presentation/    # UI layer (React Native screens, components, state/viewmodels, hooks)
```

### Dependency Rule (Strict)
- `presentation` → depends only on `domain` (`entities`, `usecases`) and `core` (`theme`, `l10n`).
- `data` → depends on `domain` (`entities`, `repository` interfaces) and external SDKs (Firebase, native crypto).
- `domain` → depends on **nothing** outside pure TypeScript and `core/errors`.

### Backend Isolation Rules
1. **Never import Firebase SDKs** (`firebase/*`, `@react-native-firebase/*`) in `presentation/`, `domain/`, or `core/theme/`.
2. All backend calls must go through **abstract repository interfaces** in `domain/repository/` and abstract datasource interfaces in `data/datasources/`.
3. Concrete Firebase implementations (e.g., `FirebaseStreakRepository`, `FirestoreChatDataSource`) live strictly in `data/` and are wired via `configs/` / `core/di/`.
4. **Entities vs. Models:**
   - `entities/` represent pure app state (e.g., JavaScript `Date`, typed IDs).
   - `models/` handle serialization/deserialization (e.g., Firestore `Timestamp`, JSON) and expose `.toEntity()` / `.fromEntity()` mappers.

### SOLID Enforcement
- **S (Single Responsibility):** One use case per action (e.g., `LogDailyCheckInUseCase`, `ResetStreakUseCase`). Keep screens thin; move logic into hooks/viewmodels and use cases.
- **O (Open/Closed):** Extend themes, validators, and notification handlers via composition/registries rather than modifying core switch blocks.
- **L (Liskov Substitution):** Mock/in-memory repositories for tests must strictly honor the same contracts and error types as Firebase repositories.
- **I (Interface Segregation):** Split large repository contracts (e.g., separate `ChatMessageRepository` from `GroupMembershipRepository`).
- **D (Dependency Inversion):** Components and use cases depend on repository abstractions injected via DI/context, never concrete classes.

---

## 5. Privacy, Security & E2E Encryption Rules
Given the sensitive nature of this app, privacy is non-negotiable:
1. **E2E Chat Encryption:**
   - All encryption/decryption happens **on-device** before data reaches Firebase.
   - Never log plaintext messages, private keys, or sensitive user relapse notes in console logs, crashlytics, or analytics.
   - Private keys must be stored exclusively in hardware-backed storage (**iOS Keychain / Secure Enclave** via Swift, **Android Keystore** via Kotlin).
   - Firebase Firestore and Cloud Functions must only ever store/route ciphertext, public keys, and minimal encrypted metadata.
2. **Firebase Security (`server/`):**
   - Enforce strict Firestore Security Rules: users can only read/write their own streak/calendar logs and groups they belong to.
   - Leaderboard entries must be written via trusted Cloud Functions or strictly validated rules to prevent score spoofing.
   - Never expose PII (emails, phone numbers) in public leaderboard or group documents.

---

## 6. Native Modules (Swift & Kotlin)
- Native code lives in `mobile/ios/` (Swift) and `mobile/android/` (Kotlin).
- Use native modules only when JS/TS cannot satisfy requirements cleanly or securely:
  - Hardware-backed key storage & cryptographic primitives (if using native crypto).
  - Home screen widgets (streak counter) / rich local notifications / biometric app lock.
- Wrap every native module behind a TypeScript interface in `core/` or `data/datasources/` so the rest of the app remains platform-agnostic and testable.

---

## 7. Localization (`l10n`) & Custom Themes
### Localization (`l10n`)
- **Zero hardcoded UI strings.** Every user-facing string (labels, errors, accessibility hints, notifications) must use the `l10n` translation system in `core/l10n/`.
- Always update the base locale file (e.g., `en.json`) when adding UI copy, using descriptive keys (`streak.checkIn.success`, `chat.encryption.verifying`).
- Support RTL-friendly layout properties (`marginStart`/`paddingEnd` or Flexbox `start`/`end` rather than `left`/`right`).

### Custom Themes
- **Zero hardcoded colors, font sizes, or spacing values** inside `presentation/` components.
- All styling must consume tokens from `core/theme/` (e.g., `theme.colors.surface`, `theme.colors.primary`, `theme.spacing.md`, `theme.typography.heading`).
- Every new UI component must support all configured themes (e.g., Light, Dark, and custom/stealth themes).

## 7A. Design System & Component Isolation (`core/ui/`)
All reusable UI primitives live in `mobile/src/core/ui/` and are shared across every feature screen.

### Isolation Rules
1. **Pure UI Only (`core/ui/`):** Components in `core/ui/` (`AppHeader`, `SurfaceCard`, `StatusBadge`, `AppButton`, `MetricTile`, `SectionHeader`) may ONLY import from `react`, `react-native`, `lucide-react-native`, and `core/theme/`. Never import feature use cases, DI containers, or Firebase inside `core/ui/`.
2. **Feature Components (`features/<name>/presentation/components/`):** Screen-specific widgets (e.g., `StreakRing`, `UrgeTriageCard`, `MonthGrid`, `DailyReflectionCard`) live inside their feature's `presentation/components/` folder and compose primitives from `core/ui/`.
3. **Reuse First:** Before creating a card, pill badge, button, header, or stat tile inside a feature, check `core/ui/index.ts` and reuse/extend the existing primitive.
4. **Thin Screens:** `presentation/screens/*Screen.tsx` files only compose isolated components and bind them to a feature hook (e.g., `useStreak`, `useCalendar`).

---

## 8. Coding Standards & Agent Workflow
### Before Writing Code
1. Identify the affected layer(s): `domain`, `data`, `presentation`, `core`, `server`, or `landing-pages`.
2. Check existing repository interfaces and theme/l10n keys before creating new ones.
3. Keep changes scoped to the requested feature; do not refactor unrelated features without explicit instruction.

### Testing Requirements
- **Domain (`usecases/`, `entities/`):** Must have unit tests with zero mocks of Firebase (use in-memory/fake repositories).
- **Data (`models/`, `repository/`):** Test DTO-to-entity mapping and error translation.
- **Presentation:** Test critical user flows (check-in, streak reset, E2E key verification state) using mocked use cases/repositories.
- **Server:** Write Firestore Security Rule tests and Cloud Function unit tests for leaderboard, group permissions, and auth triggers.

### Verification Checklist (Run Before Completing Any Task)
- [ ] TypeScript typecheck passes (`mobile/` and `server/`).
- [ ] Linter and formatter pass.
- [ ] Unit tests pass.
- [ ] No Firebase imports exist in `domain/` or `presentation/`.
- [ ] No hardcoded strings or color hex codes exist in `presentation/`.
- [ ] No private keys, plaintext chat payloads, or sensitive user logs are printed.

---

### A Few Quick Recommendations as You Set Up the Repo
1. **Add a `mobile/src/features/` skeleton early:** Create one reference feature (e.g., `streak/`) with `domain/`, `data/`, and `presentation/` so AI agents can mirror that exact pattern when building `calendar`, `leaderboard`, `groups`, and `chat`.
2. **Consider "Stealth Mode" in `core/theme/` + native:** Apps in this category often benefit from discreet app icons/names (via Swift/Kotlin alternate icons) and biometric lock—your native layer + custom theme architecture fits that nicely.
3. **Update the Verification Checklist commands:** Once you initialize `package.json` in `mobile/`, `server/`, and `landing-pages/`, replace the generic checklist items at the bottom with your exact CLI commands (e.g., `npm run typecheck`, `npm test`, `firebase emulators:exec`).
