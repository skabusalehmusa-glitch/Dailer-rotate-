package com.rotarydail.app.ui.components

import android.graphics.Paint
import android.graphics.Typeface
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import com.rotarydail.app.audio.RotarySoundEngine
import kotlinx.coroutines.launch
import kotlin.math.*

private data class HoleDef(
    val digit: String,
    val letters: String,
    val angleDeg: Float,
    val maxPullDeg: Float,
    val pulses: Int
)

private const val STOP_DEG = 30f
private const val STEP_DEG = 28.5f

private val LETTERS = listOf("", "ABC", "DEF", "GHI", "JKL", "MNO", "PRS", "TUV", "WXY", "OPR")
private val HOLES = listOf("1", "2", "3", "4", "5", "6", "7", "8", "9", "0").mapIndexed { idx, d ->
    val angle = -28f - STEP_DEG * idx
    HoleDef(digit = d, letters = LETTERS[idx], angleDeg = angle, maxPullDeg = STOP_DEG - angle, pulses = idx + 1)
}

/**
 * Pin-to-pin Compose rotary dial matching the black glassmorphism web preview:
 * smoked glass outer bezel, obsidian enamel number plate with ivory engraved serif
 * digits & exchange letters, brushed-brass rotating wheel, glossy black Bakelite
 * center cap, and curved brass finger stop claw.
 */
@Composable
fun MechanicalRotaryDial(
    modifier: Modifier = Modifier,
    carrierLabel: String = "JIO",
    dialSpeed: Float = 1.0f,
    soundEngine: RotarySoundEngine? = null,
    onDigitDialed: (String) -> Unit
) {
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    val rotation = remember { Animatable(0f) }
    var activeHole by remember { mutableStateOf<HoleDef?>(null) }
    var lastAngle by remember { mutableFloatStateOf(0f) }
    var lastClickStep by remember { mutableIntStateOf(0) }

    Canvas(
        modifier = modifier.pointerInput(dialSpeed) {
            val center = Offset(size.width / 2f, size.height / 2f)
            val minDim = minOf(size.width, size.height).toFloat()
            val holeRingRadius = minDim * 0.34f
            val holeRadius = minDim * 0.088f

            detectDragGestures(
                onDragStart = { start ->
                    activeHole = HOLES.minByOrNull { h ->
                        val rad = Math.toRadians(h.angleDeg.toDouble())
                        val hx = center.x + holeRingRadius * cos(rad).toFloat()
                        val hy = center.y + holeRingRadius * sin(rad).toFloat()
                        hypot(start.x - hx, start.y - hy)
                    }?.takeIf { h ->
                        val rad = Math.toRadians(h.angleDeg.toDouble())
                        val hx = center.x + holeRingRadius * cos(rad).toFloat()
                        val hy = center.y + holeRingRadius * sin(rad).toFloat()
                        hypot(start.x - hx, start.y - hy) <= holeRadius * 1.45f
                    }
                    lastAngle = Math.toDegrees(
                        atan2((start.y - center.y).toDouble(), (start.x - center.x).toDouble())
                    ).toFloat()
                    lastClickStep = 0
                    if (activeHole != null) {
                        soundEngine?.playWindClick()
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    }
                },
                onDrag = { change, _ ->
                    val hole = activeHole
                    if (hole != null) {
                        change.consume()
                        val currentAngle = Math.toDegrees(
                            atan2(
                                (change.position.y - center.y).toDouble(),
                                (change.position.x - center.x).toDouble()
                            )
                        ).toFloat()
                        var delta = currentAngle - lastAngle
                        if (delta > 180f) delta -= 360f
                        if (delta < -180f) delta += 360f
                        lastAngle = currentAngle

                        val next = (rotation.value + delta).coerceIn(0f, hole.maxPullDeg)
                        scope.launch { rotation.snapTo(next) }
                        val step = (next / 24f).toInt()
                        if (step > lastClickStep) {
                            lastClickStep = step
                            soundEngine?.playWindClick()
                            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        }
                        if (next >= hole.maxPullDeg - 1.5f && rotation.value < hole.maxPullDeg - 1.5f) {
                            soundEngine?.playStopHit()
                        }
                    }
                },
                onDragEnd = {
                    val hole = activeHole
                    if (hole != null) {
                        val pulled = rotation.value
                        val commit = pulled >= hole.maxPullDeg * 0.72f
                        val returnMs = ((pulled / (285f * dialSpeed.coerceIn(0.6f, 1.5f))) * 1000f)
                            .toInt().coerceAtLeast(190)

                        scope.launch {
                            val pulseDelay = (returnMs / hole.pulses.coerceAtLeast(1)).toLong()
                            if (commit) {
                                launch {
                                    repeat(hole.pulses) {
                                        kotlinx.coroutines.delay(pulseDelay)
                                        soundEngine?.playReturnPulse()
                                    }
                                }
                            }
                            rotation.animateTo(
                                0f,
                                animationSpec = tween(returnMs, easing = FastOutSlowInEasing)
                            )
                            soundEngine?.playHomeClunk()
                            if (commit) {
                                haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                                onDigitDialed(hole.digit)
                            }
                            activeHole = null
                        }
                    }
                }
            )
        }
    ) {
        val radius = size.minDimension / 2f
        val holeRingR = radius * 0.675f
        val holeR = radius * 0.14f

        // Frosted smoked outer rim
        drawCircle(
            color = Color(0x22FFFFFF),
            radius = radius,
            style = Stroke(width = 3f)
        )
        drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFF1F1F26), Color(0xFF0A0A0D))),
            radius = radius * 0.96f
        )

        // Engraved ivory digits & vintage exchange letters on obsidian enamel plate
        val digitPaint = Paint().apply {
            isAntiAlias = true
            color = android.graphics.Color.parseColor("#F4F4F6")
            textAlign = Paint.Align.CENTER
            typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
            textSize = radius * 0.165f
        }
        val letterPaint = Paint().apply {
            isAntiAlias = true
            color = android.graphics.Color.parseColor("#B8B8C2")
            textAlign = Paint.Align.CENTER
            typeface = Typeface.create(Typeface.SERIF, Typeface.NORMAL)
            textSize = radius * 0.048f
        }

        // Rotating brushed-brass finger wheel ring
        rotate(degrees = rotation.value) {
            drawCircle(
                brush = Brush.sweepGradient(
                    listOf(
                        Color(0xFF8C6626),
                        Color(0xFFE7C87D),
                        Color(0xFF9F742C),
                        Color(0xFFF3DCA0),
                        Color(0xFF6B4A18),
                        Color(0xFFD8AF5E),
                        Color(0xFF8C6626)
                    )
                ),
                radius = radius * 0.88f,
                style = Stroke(width = radius * 0.44f)
            )
            HOLES.forEach { hole ->
                val rad = Math.toRadians(hole.angleDeg.toDouble())
                val pos = Offset(
                    center.x + holeRingR * cos(rad).toFloat(),
                    center.y + holeRingR * sin(rad).toFloat()
                )
                drawCircle(color = Color(0xFF0D0D11), radius = holeR, center = pos)
                drawCircle(
                    color = Color(0x88F5DB9C),
                    radius = holeR,
                    center = pos,
                    style = Stroke(width = 2.6f)
                )
            }
        }

        // Stationary digits visible cleanly inside each resting hole
        HOLES.forEach { hole ->
            val rad = Math.toRadians(hole.angleDeg.toDouble())
            val pos = Offset(
                center.x + holeRingR * cos(rad).toFloat(),
                center.y + holeRingR * sin(rad).toFloat()
            )
            drawContext.canvas.nativeCanvas.drawText(
                hole.digit,
                pos.x,
                if (hole.letters.isEmpty()) pos.y + digitPaint.textSize * 0.34f else pos.y + digitPaint.textSize * 0.1f,
                digitPaint
            )
            if (hole.letters.isNotEmpty()) {
                drawContext.canvas.nativeCanvas.drawText(
                    hole.letters,
                    pos.x,
                    pos.y + holeR * 0.56f,
                    letterPaint
                )
            }
        }

        // Stationary center brass collar + glossy Black Bakelite cap
        drawCircle(
            brush = Brush.linearGradient(listOf(Color(0xFFF2D692), Color(0xFF704D18))),
            radius = radius * 0.43f
        )
        drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFF282830), Color(0xFF070709))),
            radius = radius * 0.38f
        )

        val titlePaint = Paint().apply {
            isAntiAlias = true
            color = android.graphics.Color.parseColor("#F4E4BC")
            textAlign = Paint.Align.CENTER
            typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
            textSize = radius * 0.11f
        }
        val subPaint = Paint().apply {
            isAntiAlias = true
            color = android.graphics.Color.parseColor("#B4B4BE")
            textAlign = Paint.Align.CENTER
            typeface = Typeface.MONOSPACE
            textSize = radius * 0.048f
        }
        drawContext.canvas.nativeCanvas.drawText("+91 · INDIA", center.x, center.y - radius * 0.09f, subPaint)
        drawContext.canvas.nativeCanvas.drawText("Rotary dail", center.x, center.y + radius * 0.045f, titlePaint)
        drawContext.canvas.nativeCanvas.drawText(
            activeHole?.let { "DIAL · ${it.digit}" } ?: carrierLabel.uppercase(),
            center.x,
            center.y + radius * 0.16f,
            subPaint
        )

        // Curved brass finger stop claw at 4 o'clock
        val sRad = Math.toRadians((STOP_DEG + 4f).toDouble())
        val outerP = Offset(
            center.x + radius * 0.92f * cos(sRad).toFloat(),
            center.y + radius * 0.92f * sin(sRad).toFloat()
        )
        val tipP = Offset(
            center.x + radius * 0.56f * cos(sRad + 0.12).toFloat(),
            center.y + radius * 0.56f * sin(sRad + 0.12).toFloat()
        )
        val baseP = Offset(
            center.x + radius * 0.92f * cos(sRad + 0.24).toFloat(),
            center.y + radius * 0.92f * sin(sRad + 0.24).toFloat()
        )
        val claw = Path().apply {
            moveTo(outerP.x, outerP.y)
            lineTo(tipP.x, tipP.y)
            lineTo(baseP.x, baseP.y)
            close()
        }
        drawPath(
            path = claw,
            brush = Brush.linearGradient(listOf(Color(0xFFF6E0A8), Color(0xFF7D561B)))
        )
    }
}
