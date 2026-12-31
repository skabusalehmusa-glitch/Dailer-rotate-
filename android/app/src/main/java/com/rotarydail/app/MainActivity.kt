package com.rotarydail.app

import android.Manifest
import android.app.role.RoleManager
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.provider.ContactsContract
import android.telecom.TelecomManager
import android.telephony.SmsManager
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import androidx.core.view.WindowCompat
import com.rotarydail.app.audio.RotarySoundEngine
import com.rotarydail.app.data.DeviceRepositories
import com.rotarydail.app.telecom.SimAccountManager
import com.rotarydail.app.ui.screens.RotaryDailApp

class MainActivity : ComponentActivity() {

    private lateinit var simAccountManager: SimAccountManager
    private lateinit var repositories: DeviceRepositories
    private lateinit var soundEngine: RotarySoundEngine
    private var refreshTrigger by mutableIntStateOf(0)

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
        WindowCompat.setDecorFitsSystemWindows(window, false)

        simAccountManager = SimAccountManager(this)
        repositories = DeviceRepositories(this)
        soundEngine = RotarySoundEngine()

        requestCorePermissions()

        setContent {
            RotaryDailApp(
                repos = repositories,
                simManager = simAccountManager,
                soundEngine = soundEngine,
                refreshTrigger = refreshTrigger,
                onSendQuickSms = { phone, message -> sendQuickDeclineSms(phone, message) },
                onRequestRoleDialer = { requestDefaultDialerRole() },
                onOpenContactsInsert = { openSystemAddContact() }
            )
        }
    }

    override fun onResume() {
        super.onResume()
        refreshTrigger++
    }

    override fun onDestroy() {
        soundEngine.release()
        super.onDestroy()
    }

    private fun sendQuickDeclineSms(phone: String, message: String) {
        val clean = phone.trim()
        if (clean.isEmpty()) return
        try {
            val smsManager: SmsManager = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                getSystemService(SmsManager::class.java)
            } else {
                @Suppress("DEPRECATION")
                SmsManager.getDefault()
            }
            smsManager.sendTextMessage(clean, null, message, null, null)
            Toast.makeText(this, "SMS reply sent", Toast.LENGTH_SHORT).show()
        } catch (_: Throwable) {
            Toast.makeText(this, "SMS permission needed to send quick reply", Toast.LENGTH_SHORT).show()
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
                Manifest.permission.WRITE_CONTACTS,
                Manifest.permission.READ_CALL_LOG,
                Manifest.permission.ANSWER_PHONE_CALLS,
                Manifest.permission.SEND_SMS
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
