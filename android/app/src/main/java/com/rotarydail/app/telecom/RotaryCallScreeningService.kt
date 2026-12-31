package com.rotarydail.app.telecom

import android.content.Context
import android.telecom.Call
import android.telecom.CallScreeningService

/**
 * Screens incoming calls against the user's locally blocked numbers list.
 */
class RotaryCallScreeningService : CallScreeningService() {

    override fun onScreenCall(callDetails: Call.Details) {
        val incomingNumber = callDetails.handle?.schemeSpecificPart.orEmpty()
        val prefs = getSharedPreferences("rotary_dail_blocked", Context.MODE_PRIVATE)
        val blockedSet = prefs.getStringSet("numbers", emptySet()) ?: emptySet()

        val shouldBlock = incomingNumber.isNotBlank() && blockedSet.contains(incomingNumber)

        val response = CallResponse.Builder()
            .setDisallowCall(shouldBlock)
            .setRejectCall(shouldBlock)
            .setSkipCallLog(false)
            .setSkipNotification(shouldBlock)
            .build()

        respondToCall(callDetails, response)
    }
}
