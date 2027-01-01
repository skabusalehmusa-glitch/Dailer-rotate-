# Permanent Android Update Signing Setup

Android only allows an APK update to install **over the existing app (without deleting it)** when the new APK is signed with the **exact same signing key**.

By default, GitHub Actions caches the signing key automatically so consecutive releases update seamlessly. However, GitHub clears unused Actions caches after **7 days** of inactivity.

To make updates work seamlessly **forever**, add these 4 secrets once in GitHub:

1. **Generate one signing key** (on Termux/Android, Linux, or macOS):

   ```bash
   keytool -genkeypair \
     -keystore rotarydail-release.jks \
     -alias rotarydail \
     -keyalg RSA \
     -keysize 2048 \
     -validity 10000
   ```

2. **Encode the file to Base64** (single line):

   ```bash
   base64 -w 0 rotarydail-release.jks > keystore.b64
   ```

   *(On macOS use `base64 -i rotarydail-release.jks | tr -d '\n' > keystore.b64`)*

3. **Add 4 repository secrets** in GitHub → **Settings → Secrets and variables → Actions → New repository secret**:
   - `KEYSTORE_BASE64`: paste the contents of `keystore.b64`
   - `KEYSTORE_PASSWORD`: the keystore password you picked
   - `KEY_ALIAS`: `rotarydail`
   - `KEY_PASSWORD`: the key password you picked

4. **Re-run the Build workflow** once. Save `rotarydail-release.jks` safely offline (never commit it to git).

After that one-time setup, every future release shares the exact same **Cert SHA-256** (shown in the GitHub release notes) and updates in-place with zero package conflicts.
