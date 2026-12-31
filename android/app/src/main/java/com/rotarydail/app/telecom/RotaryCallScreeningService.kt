package com.rotarydail.app.telecom

import android.content.Context
import android.telecom.Call
import android.telecom.CallScreeningService
import java.util.Calendar

/**
 * India-first CallScreeningService for com.rotarydail.app.
 * Evaluation priority:
 *  1. Emergency numbers (112, 100, 108, 101) — always allowed
 *  2. Allowlist (Wish List) — bypasses Block Unknown, Spam & DND
 *  3. Explicit blocklist
 *  4. Private / withheld caller ID
 *  5. TRAI +91 140 / +91 160 telemarketing spam prefix filter
 *  6. Block unknown callers
 *  7. DND quiet-hours schedule
 */
class RotaryCallScreeningService : CallScreeningService() {

    private val emergencyNumbers = setOf("112", "100", "108", "101")

    override fun onScreenCall(callDetails: Call.Details) {
        val rawNumber = callDetails.handle?.schemeSpecificPart.orEmpty()
        val normalized = normalizeIndian10(rawNumber)

        if (normalized in emergencyNumbers) {
            allow(callDetails)
            return
        }

        val prefs = getSharedPreferences("rotary_dail_india_rules", Context.MODE_PRIVATE)
        val allowlist = prefs.getStringSet("allowlist", emptySet()) ?: emptySet()
        val blocked = prefs.getStringSet("blocked", emptySet()) ?: emptySet()
        val blockUnknown = prefs.getBoolean("block_unknown", false)
        val blockPrivate = prefs.getBoolean("block_private", true)
        val blockSpamPrefixes = prefs.getBoolean("block_spam_prefixes", true)
        val dndEnabled = prefs.getBoolean("dnd_enabled", false)
        val dndStartMin = prefs.getInt("dnd_start_min", 22 * 60)
        val dndEndMin = prefs.getInt("dnd_end_min", 7 * 60)

        // Allowlist always rings through
        if (normalized.isNotBlank() && allowlist.contains(normalized)) {
            allow(callDetails)
            return
        }

        // Explicit blocklist
        if (normalized.isNotBlank() && blocked.contains(normalized)) {
            disallow(callDetails)
            return
        }

        // Private / hidden number
        if (normalized.isBlank() && blockPrivate) {
            disallow(callDetails)
            return
        }

        // TRAI +91 140 / +91 160 promotional/telemarketer series
        if (blockSpamPrefixes && (normalized.startsWith("140") || normalized.startsWith("160"))) {
            disallow(callDetails)
            return
        }

        // Unknown caller check (contact displayName added in API 30)
        val isSavedContact = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.R) {
            !callDetails.contactDisplayName.isNullOrBlank()
        } else {
            true
        }
        if (blockUnknown && !isSavedContact) {
            disallow(callDetails)
            return
        }

        // DND schedule window (Allowlist already passed above)
        if (dndEnabled && isInsideWindow(dndStartMin, dndEndMin)) {
            val silence = CallResponse.Builder()
                .setDisallowCall(false)
                .setSilenceCall(true)
                .setSkipCallLog(false)
                .setSkipNotification(false)
                .build()
            respondToCall(callDetails, silence)
            return
        }

        allow(callDetails)
    }

    private fun normalizeIndian10(input: String): String {
        val digits = input.filter { it.isDigit() }
        return when {
            digits.length == 12 && digits.startsWith("91") -> digits.substring(2)
            digits.length == 11 && digits.startsWith("0") -> digits.substring(1)
            else -> digits
        }
    }

    private fun isInsideWindow(startMin: Int, endMin: Int): Boolean {
        val cal = Calendar.getInstance()
        val cur = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
        return if (startMin <= endMin) cur in startMin until endMin else (cur >= startMin || cur < endMin)
    }

    private fun allow(details: Call.Details) {
        respondToCall(
            details,
            CallResponse.Builder()
                .setDisallowCall(false)
                .setRejectCall(false)
                .build()
        )
    }

    private fun disallow(details: Call.Details) {
        respondToCall(
            details,
            CallResponse.Builder()
                .setDisallowCall(true)
                .setRejectCall(true)
                .setSkipCallLog(false)
                .setSkipNotification(true)
                .build()
        )
    }
}
