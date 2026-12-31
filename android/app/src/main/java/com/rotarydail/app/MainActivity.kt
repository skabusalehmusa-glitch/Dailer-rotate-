package com.rotarydail.app

import android.Manifest
import android.app.role.RoleManager
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.telecom.TelecomManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.rotarydail.app.telecom.SimAccountManager
import com.rotarydail.app.ui.components.MechanicalRotaryDial

class MainActivity : ComponentActivity() {

    private lateinit var simAccountManager: SimAccountManager

    private val defaultDialerLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { /* RoleManager result reflected automatically in TelecomManager */ }

    private val permissionsLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { /* Refresh SIM accounts and contacts after grant */ }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        simAccountManager = SimAccountManager(this)
        requestCorePermissions()
        requestDefaultDialerRole()

        setContent {
            var dialedNumber by remember { mutableStateOf("") }
            val simAccounts = remember { simAccountManager.getAvailableSimAccounts() }

            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color(0xFF140E0A))
                    .padding(horizontal = 20.dp, vertical = 28.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.SpaceBetween
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = "Rotary dail",
                        color = Color(0xFFE7C67E),
                        fontSize = 26.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Serif
                    )
                    Spacer(Modifier.height(14.dp))
                    Text(
                        text = if (dialedNumber.isEmpty()) "—" else dialedNumber,
                        color = Color(0xFFF3E7CF),
                        fontSize = 30.sp,
                        fontFamily = FontFamily.Serif
                    )
                }

                MechanicalRotaryDial(
                    modifier = Modifier.size(310.dp),
                    onDigitDialed = { digit ->
                        if (dialedNumber.length < 16) dialedNumber += digit
                    }
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceEvenly
                ) {
                    Button(onClick = { dialedNumber = "" }) { Text("Clear") }
                    Button(onClick = {
                        if (dialedNumber.isNotEmpty()) {
                            simAccountManager.placeCall(
                                number = dialedNumber,
                                accountHandle = simAccounts.firstOrNull()?.handle
                            )
                        }
                    }) { Text("Call") }
                    Button(onClick = {
                        if (dialedNumber.isNotEmpty()) dialedNumber = dialedNumber.dropLast(1)
                    }) { Text("Delete") }
                }
            }
        }
    }

    private fun requestCorePermissions() {
        permissionsLauncher.launch(
            arrayOf(
                Manifest.permission.CALL_PHONE,
                Manifest.permission.READ_PHONE_STATE,
                Manifest.permission.READ_CONTACTS,
                Manifest.permission.WRITE_CONTACTS,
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
            }
        } else {
            val intent = Intent(TelecomManager.ACTION_CHANGE_DEFAULT_DIALER).apply {
                putExtra(TelecomManager.EXTRA_CHANGE_DEFAULT_DIALER_PACKAGE_NAME, packageName)
            }
            defaultDialerLauncher.launch(intent)
        }
    }
}
