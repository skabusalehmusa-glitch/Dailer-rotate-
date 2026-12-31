package com.rotarydail.app.telecom

import android.annotation.SuppressLint
import android.content.Context
import android.net.Uri
import android.os.Bundle
import android.telecom.PhoneAccountHandle
import android.telecom.TelecomManager

data class SimAccountInfo(
    val handle: PhoneAccountHandle,
    val label: String,
    val slotIndex: Int
)

/**
 * Queries real device SIM accounts and places cellular calls through TelecomManager
 * with explicit PhoneAccountHandle selection for dual-SIM phones.
 */
class SimAccountManager(private val context: Context) {

    private val telecomManager =
        context.getSystemService(Context.TELECOM_SERVICE) as TelecomManager

    @SuppressLint("MissingPermission")
    fun getAvailableSimAccounts(): List<SimAccountInfo> {
        return try {
            telecomManager.callCapablePhoneAccounts.mapIndexed { idx, handle ->
                val account = telecomManager.getPhoneAccount(handle)
                SimAccountInfo(
                    handle = handle,
                    label = account?.label?.toString() ?: "SIM ${idx + 1}",
                    slotIndex = idx
                )
            }
        } catch (_: SecurityException) {
            emptyList()
        }
    }

    @SuppressLint("MissingPermission")
    fun placeCall(number: String, accountHandle: PhoneAccountHandle?) {
        val uri = Uri.fromParts("tel", number.trim(), null)
        val extras = Bundle().apply {
            if (accountHandle != null) {
                putParcelable(TelecomManager.EXTRA_PHONE_ACCOUNT_HANDLE, accountHandle)
            }
        }
        telecomManager.placeCall(uri, extras)
    }
}
