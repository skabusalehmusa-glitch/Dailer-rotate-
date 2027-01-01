package com.rotarydail.app.telecom

import android.content.Context
import android.content.Intent
import android.telecom.Call
import android.telecom.CallAudioState
import android.telecom.InCallService
import android.telecom.TelecomManager
import com.rotarydail.app.MainActivity
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

data class ActiveCallUiState(
    val phoneNumber: String = "",
    val state: Int = Call.STATE_NEW,
    val isMuted: Boolean = false,
    val isSpeakerOn: Boolean = false,
    val isOnHold: Boolean = false,
    val connectedTimeMs: Long = 0L,
    val simLabel: String = "",
    val isPreview: Boolean = false
)

/**
 * Genuine Android InCallService backing Incoming, Outgoing, Active, Hold,
 * Mute, Speaker, and DTMF keypad controls when Rotary dail holds ROLE_DIALER.
 * Immediately launches MainActivity so both outgoing and incoming calls display
 * the black-glassmorphism Rotary dail call screen.
 */
class RotaryInCallService : InCallService() {

    private var currentCall: Call? = null

    private val callCallback = object : Call.Callback() {
        override fun onStateChanged(call: Call, state: Int) {
            emitState(call)
        }
    }

    override fun onCallAdded(call: Call) {
        super.onCallAdded(call)
        activeInstance = this
        currentCall = call
        call.registerCallback(callCallback)
        emitState(call)
        bringCallScreenToFront()
    }

    override fun onCallRemoved(call: Call) {
        super.onCallRemoved(call)
        call.unregisterCallback(callCallback)
        if (currentCall == call) {
            currentCall = null
            _callState.value = null
        }
    }

    override fun onDestroy() {
        if (activeInstance == this) {
            activeInstance = null
        }
        super.onDestroy()
    }

    override fun onCallAudioStateChanged(audioState: CallAudioState?) {
        super.onCallAudioStateChanged(audioState)
        val existing = _callState.value ?: return
        _callState.value = existing.copy(
            isMuted = audioState?.isMuted ?: false,
            isSpeakerOn = audioState?.route == CallAudioState.ROUTE_SPEAKER
        )
    }

    fun answer() {
        currentCall?.answer(0)
    }

    fun disconnect() {
        currentCall?.disconnect()
    }

    fun toggleHold() {
        val c = currentCall ?: return
        if (c.state == Call.STATE_HOLDING) c.unhold() else c.hold()
    }

    fun toggleMute(muted: Boolean) {
        setMuted(muted)
    }

    fun toggleSpeaker(enable: Boolean) {
        setAudioRoute(
            if (enable) CallAudioState.ROUTE_SPEAKER else CallAudioState.ROUTE_EARPIECE
        )
    }

    fun sendDtmf(digit: Char) {
        currentCall?.playDtmfTone(digit)
        currentCall?.stopDtmfTone()
    }

    private fun resolveSimLabel(call: Call): String {
        return try {
            val handle = call.details.accountHandle ?: return ""
            val tm = getSystemService(Context.TELECOM_SERVICE) as TelecomManager
            val idx = tm.callCapablePhoneAccounts.indexOfFirst { it == handle }
            if (idx >= 0) "SIM ${idx + 1}" else ""
        } catch (_: Throwable) {
            ""
        }
    }

    private fun emitState(call: Call) {
        _callState.value = ActiveCallUiState(
            phoneNumber = call.details.handle?.schemeSpecificPart.orEmpty(),
            state = call.state,
            isMuted = callAudioState?.isMuted ?: false,
            isSpeakerOn = callAudioState?.route == CallAudioState.ROUTE_SPEAKER,
            isOnHold = call.state == Call.STATE_HOLDING,
            connectedTimeMs = call.details.connectTimeMillis,
            simLabel = resolveSimLabel(call),
            isPreview = false
        )
    }

    private fun bringCallScreenToFront() {
        try {
            val intent = Intent(this, MainActivity::class.java).apply {
                addFlags(
                    Intent.FLAG_ACTIVITY_NEW_TASK or
                        Intent.FLAG_ACTIVITY_SINGLE_TOP or
                        Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
                )
            }
            startActivity(intent)
        } catch (_: Throwable) {
            // System restricts background start on some OEMs unless user is inside dialer
        }
    }

    companion object {
        var activeInstance: RotaryInCallService? = null
            private set

        private val _callState = MutableStateFlow<ActiveCallUiState?>(null)
        val callState: StateFlow<ActiveCallUiState?> = _callState
    }
}
