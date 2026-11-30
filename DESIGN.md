# DESIGN.md — Not Fap Time

## 1. Design Philosophy & Brand Identity
**Not Fap Time** is designed to feel like a modern performance and accountability companion—closer to **Linear, Discord, or Whoop** than a clinical or religious recovery app.

### Core Principles
1. **Discipline Without Shame:** Never punish relapses with harsh blood-red UI or guilt-inducing copy. Resets are framed calmly as data points to learn from and move forward.
2. **Dark-First & Discreet:** Users frequently check in late at night or in public spaces. The default dark palette reduces eye strain and blends in like a modern productivity/messaging app.
3. **Reward Momentum:** Streaks, calendar continuity, and group accountability should feel crisp, motivating, and tactile.
4. **Zero Hardcoded Styles:** Every color, font style, spacing unit, and radius in `presentation/` must come from `mobile/src/core/theme/`.

---

## 2. Color System & Themes
The app ships with three built-in themes managed by `core/theme/ThemeProvider`:
1. **Kinetic Dark** *(Default)*
2. **Kinetic Light**
3. **Stealth** *(Privacy-first monochrome mode for public spaces)*

### Semantic Color Tokens

| Token | Kinetic Dark (Default) | Kinetic Light | Stealth (Monochrome) | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `background` | `#0B0E14` | `#F6F8FC` | `#09090B` | Root screen background |
| `surface` | `#141923` | `#FFFFFF` | `#121215` | Cards, calendar grid, chat bubbles (incoming) |
| `surfaceElevated` | `#1E2534` | `#EEF2F9` | `#1C1C21` | Bottom sheets, modals, active rows, input bar |
| `primary` | `#6366F1` | `#4F46E5` | `#E4E4E7` | Primary CTAs, active nav tab, outgoing chat bubble |
| `onPrimary` | `#FFFFFF` | `#FFFFFF` | `#09090B` | Text/icons placed on `primary` |
| `streak` | `#00E5A3` | `#059669` | `#D4D4D8` | Active streak ring, completed calendar days, E2E verified icon |
| `milestone` | `#F59E0B` | `#D97706` | `#A1A1AA` | 7/30/90-day badges, top leaderboard ranks |
| `reset` | `#FB7185` | `#E11D48` | `#71717A` | Streak reset state, Urge SOS trigger, destructive confirm |
| `textPrimary` | `#F8FAFC` | `#0F172A` | `#FAFAFA` | Titles, streak counters, message body |
| `textSecondary` | `#94A3B8` | `#475569` | `#A1A1AA` | Timestamps, labels, subtitles |
| `textMuted` | `#64748B` | `#94A3B8` | `#52525B` | Disabled states, placeholders |
| `border` | `#232B3B` | `#E2E8F0` | `#27272A` | Card outlines, dividers, input borders |

### Color Usage Rules
- **Never** use `streak` (`#00E5A3`) for large background fills; reserve it for accents, progress indicators, icons, and 10–15% tinted pill backgrounds.
- **Tinted Badges:** For status pills (e.g., "Day 14", "E2E Encrypted"), use the semantic color at `12%–16%` opacity for the pill background and `100%` for text/icon.
- **Elevation in Dark Mode:** Avoid heavy drop shadows on dark backgrounds. Differentiate depth using `background` → `surface` → `surfaceElevated` + `1px` `border` strokes.

---

## 3. Typography
Use clean, geometric sans-serif typography (**Inter** or **Plus Jakarta Sans**, falling back to **SF Pro** on iOS and **Roboto** on Android).

### Type Scale
| Token | Size / Line Height | Weight | Usage |
| :--- | :--- | :--- | :--- |
| `display` | `40px / 44px` | `700` (Bold) | Hero streak day count |
| `h1` | `26px / 32px` | `700` (Bold) | Screen headers |
| `h2` | `20px / 26px` | `600` (SemiBold) | Section titles, group names |
| `h3` | `17px / 22px` | `600` (SemiBold) | Card headers, modal titles |
| `body` | `15px / 22px` | `400` (Regular) | Chat messages, notes, descriptions |
| `bodyStrong` | `15px / 22px` | `600` (SemiBold) | Leaderboard usernames, primary list items |
| `caption` | `13px / 18px` | `500` (Medium) | Calendar weekdays, timestamps, secondary labels |
| `micro` | `11px / 14px` | `600` (SemiBold) | Tab labels, status pills, rank numbers |

### Numeric Rules
- Always apply `fontVariant: ['tabular-nums']` to **streak counters, live timers, calendar dates, and leaderboard scores** so digits align cleanly and never jitter during updates.

---

## 4. Spacing, Radii & Layout Grid
All spacing follows a **4pt base grid**.

### Spacing Tokens
- `xs`: `4px` (tight icon/text gaps)
- `sm`: `8px` (compact element padding, list item gaps)
- `md`: `16px` (standard card padding, screen horizontal gutter)
- `lg`: `24px` (section separation)
- `xl`: `32px` (hero spacing)
- `xxl`: `48px` (major vertical breathing room)

### Border Radius Tokens
- `sm`: `8px` (small badges, calendar day cells, inline inputs)
- `md`: `14px` (chat bubbles, buttons, list rows)
- `lg`: `20px` (feature cards, bottom sheets, modals)
- `pill`: `9999px` (pills, avatars, floating SOS button)

### Layout & `l10n` Rules
- Screen horizontal margin: `16px` (`spacing.md`).
- Minimum touch target: `44x44px` for all interactive elements.
- **RTL Readiness:** Always use `marginStart` / `marginEnd`, `paddingStart` / `paddingEnd`, and Flexbox `start` / `end` instead of `left` / `right`.
- Never allow fixed-width buttons that clip translated strings; allow text wrapping or flexible widths.

---

## 5. Feature-Specific UI Patterns

### A. Streak Home & Calendar
- **Hero Streak Module:** Centered circular progress ring (`streak` `#00E5A3` on `surfaceElevated` track) displaying current day count (`display` + `tabular-nums`) and next milestone target (e.g., `14 / 30 days`).
- **Daily Check-In CTA:** Single high-contrast `primary` button (`Check In Today`) that transitions to a calm confirmed pill (`Checked In ✓`) after completion.
- **Calendar Grid States:**
  - *Clean Day:* Soft `streak` tint (`15%`) with `streak` dot or checkmark.
  - *Today (Pending):* `2px` `primary` outline ring.
  - *Reset Day:* Subtle `reset` (`15%`) tint or hollow coral dot—never an aggressive red block.
  - *Milestone Day (7, 14, 30, 90, 365):* `milestone` (`#F59E0B`) ring/badge.
- **Reset Flow:** Tapping "Reset Streak" opens a bottom sheet with an empathetic prompt, optional private trigger tag (e.g., *Stress, Boredom, Late Night*), and a calm confirmation button.

### B. Leaderboard
- **Privacy First:** Display generated pseudonyms/handles and abstract geometric or animal avatars—never real names or emails.
- **Top 3 Podium / Highlights:** Ranks `#1–#3` receive subtle `milestone` gold/silver/bronze accent badges without overwhelming the list.
- **Sticky User Row:** Pin the current user's rank card (`surfaceElevated` + `1px` `primary` border) at the bottom or top of the viewport so they always see their position without scrolling.

### C. Groups & E2E Encrypted Chat
- **Encryption Indicator:** Every chat header displays a compact lock pill (`streak` lock icon + localized `"End-to-End Encrypted"`). Tapping it opens a key-fingerprint verification sheet.
- **Message Bubbles:**
  - *Outgoing:* `primary` background with `onPrimary` text; bottom-end corner slightly tighter (`sm` radius on tail corner, `md` on others).
  - *Incoming:* `surface` background with `1px` `border` and `textPrimary`.
- **Encrypted Media / Safety:** Never auto-preview external links without a tap-to-open confirmation. Never expose message text in push notifications—show generic copy (e.g., `"New encrypted message in <Group>"`).
- **Group Accountability Cards:** Show group streak average or active check-in count (`3/5 checked in today`) at the top of the group view.

### D. Urge SOS ("Emergency" Mode)
- Accessible within **1 tap** from the home screen (subtle floating pill or header action using `reset` outline/tint).
- Opens a distraction-free, full-screen dark modal (`#0B0E14`) featuring:
  1. Guided 60-second box-breathing animation (`4s inhale / 4s hold / 4s exhale`).
  2. One personal "Why I Started" reminder card (encrypted locally).
  3. Quick action to jump directly into the user's Accountability Group chat.

---

## 6. Motion, Haptics & Privacy UX
- **Haptics (Swift/Kotlin or Expo/RN Haptics):**
  - *Daily Check-In:* Crisp `success` notification haptic.
  - *Milestone Unlocked:* Double-pulse haptic + subtle confetti/ring glow (disabled if OS `Reduce Motion` is enabled).
  - *SOS Breathing:* Gentle rhythmic tick on phase transitions.
- **Privacy Shield (App Switcher & Lock):**
  - Blur or cover app snapshot in the iOS/Android app switcher using a solid `background` + minimal app mark.
  - Biometric lock screen (FaceID / TouchID / Android BiometricPrompt) uses `background` + `primary` unlock CTA with zero user data visible behind it.

---

## 7. Component Checklist Before Shipping UI
- [ ] All colors pull from `theme.colors.*` (verified in **Kinetic Dark**, **Kinetic Light**, and **Stealth**).
- [ ] All text uses `theme.typography.*` and `l10n` translation keys.
- [ ] All spacing/radii use `theme.spacing.*` and `theme.radii.*`.
- [ ] Numbers in counters/calendars/leaderboards use `tabular-nums`.
- [ ] Contrast meets **WCAG AA** (`>= 4.5:1` for body text, `>= 3:1` for large text/icons).
- [ ] No sensitive streak details or chat plaintext leak in notifications or app-switcher previews.
