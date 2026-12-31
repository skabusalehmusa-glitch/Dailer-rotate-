package com.rotarydail.app.telecom

import android.telecom.Call
import android.telecom.CallAudioState
import android.telecom.InCallService
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

data class ActiveCallUiState(
    val phoneNumber: String = "",
    val state: Int = Call.STATE_NEW,
    val isMuted: Boolean = false,
    val isSpeakerOn: Boolean = false,
    val isOnHold: Boolean = false,
    val connectedTimeMs: Long = 0L
)

/**
 * Genuine Android InCallService backing Incoming, Outgoing, Active, Hold,
 * Mute, Speaker, and DTMF keypad controls when Rotary dail holds ROLE_DIALER.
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
    }

    override fun onCallRemoved(call: Call) {
        super.onCallRemoved(call)
        call.unregisterCallback(callCallback)
        if (currentCall == call) {
            currentCall = null
            _callState.value = null
        }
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

    private fun emitState(call: Call) {
        _callState.value = ActiveCallUiState(
            phoneNumber = call.details.handle?.schemeSpecificPart.orEmpty(),
            state = call.state,
            isMuted = callAudioState?.isMuted ?: false,
            isSpeakerOn = callAudioState?.route == CallAudioState.ROUTE_SPEAKER,
            isOnHold = call.state == Call.STATE_HOLDING,
            connectedTimeMs = call.details.connectTimeMillis
        )
    }

    companion object {
        var activeInstance: RotaryInCallService? = null
            private set

        private val _callState = MutableStateFlow<ActiveCallUiState?>(null)
        val callState: StateFlow<ActiveCallUiState?> = _callState
    }
}
