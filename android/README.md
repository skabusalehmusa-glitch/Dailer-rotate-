# Rotary dail — Native Android Project (`com.rotarydail.app`)

This directory contains the native **Kotlin + Jetpack Compose** project source for **Rotary dail**, designed to compile into a genuine Android SIM dialer APK.

## Build the APK in Android Studio
1. Open the `/android` folder in **Android Studio Hedgehog / Ladybug or newer**.
2. Let Gradle sync (`compileSdk = 35`, `minSdk = 26`, `applicationId = "com.rotarydail.app"`).
3. Configure your release signing keystore in `android/app/build.gradle.kts` (`signingConfigs`) so all future updates keep the exact same signing certificate.
4. Run **Build → Generate Signed Bundle / APK** or execute `./gradlew assembleRelease`.

## Real Android Components Included
- `MainActivity.kt` — Requests `ROLE_DIALER` via `RoleManager`, runtime permissions, and mounts the Compose rotary dialer.
- `telecom/SimAccountManager.kt` — Reads real dual-SIM accounts via `TelecomManager.callCapablePhoneAccounts` and places cellular calls with `EXTRA_PHONE_ACCOUNT_HANDLE`.
- `telecom/RotaryInCallService.kt` — Genuine `InCallService` binding incoming, outgoing, active, hold, mute, speaker, and DTMF keypad tones.
- `telecom/RotaryCallScreeningService.kt` — Blocks calls listed in local screening preferences.
- `update/GitHubUpdateManager.kt` — Checks GitHub Releases API, streams APK download progress, verifies optional SHA-256 digests, and launches the system `PackageInstaller` via `FileProvider` without bypassing Android security.
- `ui/components/MechanicalRotaryDial.kt` — Touch-driven clockwise rotary wheel in Jetpack Compose with spring-return animation and haptics.

## Still Needed Before Play/Release Distribution
- Add your production keystore credentials (never commit keys to git) and set your GitHub `owner`/`repo` slug in `GitHubUpdateManager`.
- Complete the full Compose screens for Contacts (`ContactsContract`), Recents (`CallLog.Calls`), Settings (`DataStore`), and the active `InCallService` Compose overlay matching the web preview design.
- Add bundled audio files (`res/raw/*.wav`) for `SoundPool` rotary clicks and brass bell ringtones.
- Test dual-SIM handoff, call screening, and default-dialer behavior on a physical Android device with active SIM cards.
