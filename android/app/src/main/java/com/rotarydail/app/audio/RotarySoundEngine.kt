package com.rotarydail.app.audio

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.media.ToneGenerator
import android.media.AudioManager
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin
import kotlin.random.Random

/**
 * Self-contained procedural PCM audio synthesizer for Android.
 * Generates genuine rotary clicks, finger-stop clacks, spring return pulses,
 * weighted receiver pickup, and hang-up cradle clunks with zero external audio assets.
 */
class RotarySoundEngine {

    private val sampleRate = 22050
    private val toneGen = runCatching { ToneGenerator(AudioManager.STREAM_DTMF, 65) }.getOrNull()

    @Volatile
    var rotaryVolume: Float = 0.85f

    @Volatile
    var receiverVolume: Float = 0.78f

    @Volatile
    var muted: Boolean = false

    fun playWindClick() {
        if (muted || rotaryVolume <= 0.02f) return
        playShortPcm(durationMs = 26, volume = rotaryVolume * 0.65f) { i, total ->
            val env = exp(-i / (total * 0.22))
            val body = sin(2.0 * PI * 220.0 * i / sampleRate) * 0.45
            val click = (Random.nextDouble(-1.0, 1.0)) * 0.55
            (body + click) * env
        }
    }

    fun playReturnPulse() {
        if (muted || rotaryVolume <= 0.02f) return
        playShortPcm(durationMs = 30, volume = rotaryVolume * 0.85f) { i, total ->
            val env = exp(-i / (total * 0.20))
            val ping = sin(2.0 * PI * 680.0 * i / sampleRate) * 0.40
            val mech = Random.nextDouble(-1.0, 1.0) * 0.60
            (ping + mech) * env
        }
    }

    fun playStopHit() {
        if (muted || rotaryVolume <= 0.02f) return
        playShortPcm(durationMs = 52, volume = rotaryVolume * 0.85f) { i, total ->
            val env = exp(-i / (total * 0.24))
            val thud = sin(2.0 * PI * 145.0 * i / sampleRate) * 0.72
            val metal = Random.nextDouble(-1.0, 1.0) * 0.28
            (thud + metal) * env
        }
    }

    fun playHomeClunk() {
        if (muted || rotaryVolume <= 0.02f) return
        playShortPcm(durationMs = 68, volume = rotaryVolume * 0.75f) { i, total ->
            val env = exp(-i / (total * 0.28))
            sin(2.0 * PI * 108.0 * i / sampleRate) * env
        }
    }

    fun playReceiverPickup() {
        if (muted || receiverVolume <= 0.02f) return
        playShortPcm(durationMs = 140, volume = receiverVolume * 0.72f) { i, total ->
            val t = i.toDouble() / sampleRate
            val env = exp(-i / (total * 0.30))
            val lift = sin(2.0 * PI * 155.0 * t) * 0.55
            val dialTone = if (t > 0.07) {
                (sin(2.0 * PI * 350.0 * t) + sin(2.0 * PI * 440.0 * t)) * 0.14
            } else 0.0
            (lift * env) + dialTone
        }
    }

    fun playReceiverHangup() {
        if (muted || receiverVolume <= 0.02f) return
        playShortPcm(durationMs = 160, volume = receiverVolume * 0.85f) { i, total ->
            val t = i.toDouble() / sampleRate
            val env1 = exp(-i / (total * 0.16))
            val impact1 = sin(2.0 * PI * 128.0 * t) * env1 * 0.78
            val impact2 = if (t > 0.09) {
                val j = i - (0.09 * sampleRate).toInt()
                val env2 = exp(-j / (total * 0.12))
                sin(2.0 * PI * 185.0 * t) * env2 * 0.42
            } else 0.0
            impact1 + impact2
        }
    }

    fun playDtmf(digit: Char) {
        if (muted) return
        val code = when (digit) {
            '0' -> ToneGenerator.TONE_DTMF_0
            '1' -> ToneGenerator.TONE_DTMF_1
            '2' -> ToneGenerator.TONE_DTMF_2
            '3' -> ToneGenerator.TONE_DTMF_3
            '4' -> ToneGenerator.TONE_DTMF_4
            '5' -> ToneGenerator.TONE_DTMF_5
            '6' -> ToneGenerator.TONE_DTMF_6
            '7' -> ToneGenerator.TONE_DTMF_7
            '8' -> ToneGenerator.TONE_DTMF_8
            '9' -> ToneGenerator.TONE_DTMF_9
            '*' -> ToneGenerator.TONE_DTMF_S
            '#' -> ToneGenerator.TONE_DTMF_P
            else -> return
        }
        toneGen?.startTone(code, 110)
    }

    private fun playShortPcm(durationMs: Int, volume: Float, sampleFn: (Int, Int) -> Double) {
        Thread {
            try {
                val total = (sampleRate * durationMs) / 1000
                val pcm = ShortArray(total)
                for (i in 0 until total) {
                    val v = (sampleFn(i, total) * volume).coerceIn(-1.0, 1.0)
                    pcm[i] = (v * Short.MAX_VALUE).toInt().toShort()
                }
                val track = AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build()
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setBufferSizeInBytes(pcm.size * 2)
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .build()
                track.write(pcm, 0, pcm.size)
                track.play()
                Thread.sleep(durationMs.toLong() + 40L)
                track.release()
            } catch (_: Throwable) {
                // Ignore audio hardware hiccups
            }
        }.start()
    }

    fun release() {
        toneGen?.release()
    }
}
