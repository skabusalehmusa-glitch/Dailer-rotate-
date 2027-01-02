package com.rotarydail.app

import android.Manifest
import android.app.role.RoleManager
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.ContactsContract
import android.telecom.TelecomManager
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.view.WindowCompat
import com.rotarydail.app.audio.RotarySoundEngine
import com.rotarydail.app.data.DeviceRepositories
import com.rotarydail.app.data.IndiaFormat
import com.rotarydail.app.telecom.RotaryInCallService
import com.rotarydail.app.telecom.SimAccountManager
import com.rotarydail.app.ui.screens.IncomingDialRequest
import com.rotarydail.app.ui.screens.RotaryDailApp

class MainActivity : ComponentActivity() {

    private lateinit var simAccountManager: SimAccountManager
    private lateinit var repositories: DeviceRepositories
    private lateinit var soundEngine: RotarySoundEngine
    private var refreshTrigger by mutableIntStateOf(0)

    private var incomingDialRequest by mutableStateOf<IncomingDialRequest?>(null)
    private var clipboardNumberPrompt by mutableStateOf<String?>(null)
    private var clipboardRawPending: String? = null
    private var lastHandledIntentToken = 0L

    private val clipboardPrefs by lazy {
        getSharedPreferences("rotary_clipboard_prefs", Context.MODE_PRIVATE)
    }

    private val defaultDialerLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) {
        refreshTrigger++
    }

    private val permissionsLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) {
        refreshTrigger++
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        }
        WindowCompat.setDecorFitsSystemWindows(window, false)

        simAccountManager = SimAccountManager(this)
        repositories = DeviceRepositories(this)
        soundEngine = RotarySoundEngine()

        requestCorePermissions()
        handleIncomingIntent(intent)

        setContent {
            RotaryDailApp(
                repos = repositories,
                simManager = simAccountManager,
                soundEngine = soundEngine,
                refreshTrigger = refreshTrigger,
                incomingDialRequest = incomingDialRequest,
                clipboardNumberPrompt = clipboardNumberPrompt,
                onIncomingDialConsumed = { incomingDialRequest = null },
                onClipboardHandled = { markClipboardHandled() },
                onSendQuickSms = { phone, message -> sendQuickDeclineSms(phone, message) },
                onRequestRoleDialer = { requestDefaultDialerRole() },
                onOpenContactsInsert = { openSystemAddContact() }
            )
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingIntent(intent)
    }

    override fun onResume() {
        super.onResume()
        refreshTrigger++
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            window.decorView.post { checkClipboardForPhoneNumber() }
        }
    }

    override fun onDestroy() {
        soundEngine.release()
        super.onDestroy()
    }

    private fun handleIncomingIntent(intent: Intent?) {
        if (intent == null) return
        val action = intent.action ?: return
        if (action != Intent.ACTION_DIAL &&
            action != Intent.ACTION_VIEW &&
            action != Intent.ACTION_CALL
        ) {
            return
        }

        val data = intent.data ?: return
        if (!data.scheme.equals("tel", ignoreCase = true)) return
        val rawPart = data.schemeSpecificPart ?: return
        val cleaned = IndiaFormat.sanitizeDialInput(rawPart)
        if (cleaned.isEmpty()) return

        val token = System.nanoTime()
        lastHandledIntentToken = System.currentTimeMillis()
        // Suppress clipboard popup when another app directly redirects a number to us
        clipboardNumberPrompt = null
        incomingDialRequest = IncomingDialRequest(
            number = cleaned,
            autoCall = (action == Intent.ACTION_CALL),
            token = token
        )
    }

    private fun checkClipboardForPhoneNumber() {
        // Skip while a live call is on screen or right after an external tel: redirect
        if (RotaryInCallService.callState.value != null) return
        if (incomingDialRequest != null) return
        if (System.currentTimeMillis() - lastHandledIntentToken < 1500L) return

        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager ?: return
        val clip = try {
            if (!cm.hasPrimaryClip()) return
            cm.primaryClip
        } catch (_: Throwable) {
            return
        } ?: return

        if (clip.itemCount == 0) return
        val rawText = try {
            clip.getItemAt(0)?.coerceToText(this)?.toString()?.trim()
        } catch (_: Throwable) {
            null
        } ?: return

        if (rawText.isEmpty()) return
        val lastSeen = clipboardPrefs.getString("last_clipboard_text", "").orEmpty()
        if (rawText == lastSeen) return

        val extracted = IndiaFormat.extractDialableNumber(rawText) ?: return
        clipboardRawPending = rawText
        clipboardNumberPrompt = extracted
    }

    private fun markClipboardHandled() {
        clipboardRawPending?.let { raw ->
            clipboardPrefs.edit().putString("last_clipboard_text", raw).apply()
        }
        clipboardRawPending = null
        clipboardNumberPrompt = null
    }

    private fun sendQuickDeclineSms(phone: String, message: String) {
        val clean = phone.trim()
        if (clean.isEmpty()) return
        try {
            val intent = Intent(Intent.ACTION_SENDTO).apply {
                data = Uri.parse("smsto:$clean")
                putExtra("sms_body", message)
            }
            startActivity(intent)
        } catch (_: Throwable) {
            Toast.makeText(this, "No SMS app available for quick reply", Toast.LENGTH_SHORT).show()
        }
    }

    private fun openSystemAddContact() {
        val intent = Intent(Intent.ACTION_INSERT).apply {
            type = ContactsContract.Contacts.CONTENT_TYPE
        }
        runCatching { startActivity(intent) }
    }

    private fun requestCorePermissions() {
        permissionsLauncher.launch(
            arrayOf(
                Manifest.permission.CALL_PHONE,
                Manifest.permission.READ_PHONE_STATE,
                Manifest.permission.READ_CONTACTS,
                Manifest.permission.READ_CALL_LOG,
                Manifest.permission.ANSWER_PHONE_CALLS
            )
        )
    }

    private fun requestDefaultDialerRole() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = getSystemService(RoleManager::class.java)
            if (roleManager.isRoleAvailable(RoleManager.ROLE_DIALER) &&
                !roleManager.isRoleHeld(RoleManager.ROLE_DIALER)
            ) {
                defaultDialerLauncher.launch(
                    roleManager.createRequestRoleIntent(RoleManager.ROLE_DIALER)
                )
            } else {
                Toast.makeText(this, "Rotary dail is already your default dialer", Toast.LENGTH_SHORT).show()
            }
        } else {
            val intent = Intent(TelecomManager.ACTION_CHANGE_DEFAULT_DIALER).apply {
                putExtra(TelecomManager.EXTRA_CHANGE_DEFAULT_DIALER_PACKAGE_NAME, packageName)
            }
            defaultDialerLauncher.launch(intent)
        }
    }
}
