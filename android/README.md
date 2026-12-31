# Rotary dail — Android APK (`com.rotarydail.app` v2.0.0)

Native **Kotlin + Jetpack Compose** Android default dialer matching the black glassmorphism India (`+91`) preview pin-to-pin.

## Direct APK Download via GitHub Releases (No ZIP)
This repository includes `.github/workflows/build-apk.yml`.
Every push to `main` (or tag like `v2.0.0`) automatically builds the installable `.apk` and publishes **`Rotary-dail-v2.0.0.apk`** directly under the **Releases → Latest** section of your GitHub repository.

### Optional: Production Signing Key (for seamless updates)
To ensure future updates install cleanly over older versions without uninstalling, add these **Repository Secrets** on GitHub (`Settings → Secrets and variables → Actions`):
- `KEYSTORE_BASE64`: base64-encoded `.jks` keystore file
- `KEYSTORE_PASSWORD`: keystore password
- `KEY_ALIAS`: key alias
- `KEY_PASSWORD`: key password

Without secrets, the workflow still builds and publishes a ready-to-install debug APK directly on the Latest Release page.

## Included Native Features
- **Black Glassmorphism UI**: Smoked dark panels, `+91` plate, brushed-brass rotary wheel, glossy black Bakelite center cap.
- **Exact 3-Tab Bottom Bar**: `Dial` · `Recents` (with `Missed` count starting at `0`) · `Contacts`.
- **Universal `⋮` Menu**: India call rules, Allowlist, DND schedule, Dual-SIM carriers (`Jio`/`Airtel`/`Vi`/`BSNL`), audio sliders, mute, and direct GitHub `.apk` updater.
- **Real Telecom APIs**: `ROLE_DIALER`, `TelecomManager` dual-SIM call placement, `InCallService` (Mute, Speaker, Hold, DTMF), `CallScreeningService` (Emergency `112/100/108/101`, Allowlist bypass, Blocklist, Private, `+91 140/160` spam filter, Block Unknown, DND), `ContactsContract`, `CallLog.Calls`, and English/Hindi Quick Decline SMS (`SmsManager`).
- **Real Mechanical Audio**: Procedural `AudioTrack` synthesis (`RotarySoundEngine.kt`) producing rotary clicks, finger-stop clack, spring-return pulses, receiver pickup, and hang-up sounds with zero missing asset files.
