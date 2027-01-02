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
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.*

private data class HoleDef(
    val digit: String,
    val letters: String,
    val angleDeg: Float,
    val maxPullDeg: Float,
    val pulses: Int
)

private const val STOP_DEG = 32f
private const val STEP_DEG = 28.5f

private val LETTERS = listOf("", "ABC", "DEF", "GHI", "JKL", "MNO", "PRS", "TUV", "WXY", "OPR")
private val HOLES = listOf("1", "2", "3", "4", "5", "6", "7", "8", "9", "0").mapIndexed { idx, d ->
    val angle = -28f - STEP_DEG * idx
    HoleDef(
        digit = d,
        letters = LETTERS[idx],
        angleDeg = angle,
        maxPullDeg = (STOP_DEG - angle).coerceAtLeast(52f),
        pulses = idx + 1
    )
}

/**
 * Pin-to-pin Compose rotary dial matching the black glassmorphism theme:
 * centered brushed-brass finger wheel enveloping all 10 finger holes cleanly,
 * obsidian enamel number plate with engraved ivory serif digits & letters,
 * glossy black Bakelite center dome, and curved brass finger stop claw.
 *
 * Commits every dialed digit immediately on release (before spring return finishes)
 * so fast 10-digit dialing never drops digits.
 */
@Composable
fun MechanicalRotaryDial(
    modifier: Modifier = Modifier,
    carrierLabel: String = "SIM 1",
    dialSpeed: Float = 1.0f,
    soundEngine: RotarySoundEngine? = null,
    onDigitDialed: (String) -> Unit
) {
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    val currentOnDigit by rememberUpdatedState(onDigitDialed)
    val currentSoundEngine by rememberUpdatedState(soundEngine)

    val rotation = remember { Animatable(0f) }
    var activeHole by remember { mutableStateOf<HoleDef?>(null) }
    var lastDialedDigit by remember { mutableStateOf<String?>(null) }
    var returnJob by remember { mutableStateOf<Job?>(null) }
    var lastAngle by remember { mutableFloatStateOf(0f) }
    var pulledDeg by remember { mutableFloatStateOf(0f) }
    var lastClickStep by remember { mutableIntStateOf(0) }
    var hitStopOnce by remember { mutableStateOf(false) }

    Canvas(
        modifier = modifier.pointerInput(dialSpeed) {
            val center = Offset(size.width / 2f, size.height / 2f)
            val minDim = minOf(size.width, size.height).toFloat()
            val holeRingRadius = minDim * 0.345f
            val holeRadius = minDim * 0.088f

            detectDragGestures(
                onDragStart = { start ->
                    // Cancel any lingering visual return so the next digit starts cleanly
                    returnJob?.cancel()
                    scope.launch { rotation.snapTo(0f) }

                    val picked = HOLES.minByOrNull { h ->
                        val rad = Math.toRadians(h.angleDeg.toDouble())
                        val hx = center.x + holeRingRadius * cos(rad).toFloat()
                        val hy = center.y + holeRingRadius * sin(rad).toFloat()
                        hypot(start.x - hx, start.y - hy)
                    }?.takeIf { h ->
                        val rad = Math.toRadians(h.angleDeg.toDouble())
                        val hx = center.x + holeRingRadius * cos(rad).toFloat()
                        val hy = center.y + holeRingRadius * sin(rad).toFloat()
                        hypot(start.x - hx, start.y - hy) <= holeRadius * 1.6f
                    }
                    activeHole = picked
                    pulledDeg = 0f
                    lastClickStep = 0
                    hitStopOnce = false
                    lastAngle = Math.toDegrees(
                        atan2((start.y - center.y).toDouble(), (start.x - center.x).toDouble())
                    ).toFloat()
                    if (picked != null) {
                        currentSoundEngine?.playWindClick()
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

                        val next = (pulledDeg + delta).coerceIn(0f, hole.maxPullDeg)
                        pulledDeg = next
                        scope.launch { rotation.snapTo(next) }

                        val step = (next / 24f).toInt()
                        if (step > lastClickStep) {
                            lastClickStep = step
                            currentSoundEngine?.playWindClick()
                            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        }
                        if (!hitStopOnce && next >= hole.maxPullDeg - 2f) {
                            hitStopOnce = true
                            currentSoundEngine?.playStopHit()
                        }
                    }
                },
                onDragEnd = {
                    val hole = activeHole
                    if (hole != null) {
                        val pulled = pulledDeg
                        val digitToCommit = hole.digit
                        val pulses = hole.pulses
                        val commit = pulled >= hole.maxPullDeg * 0.48f
                        val returnMs = ((pulled / (310f * dialSpeed.coerceIn(0.6f, 1.5f))) * 1000f)
                            .toInt().coerceIn(170, 680)

                        // Clear active selection immediately and commit digit RIGHT AWAY
                        // so rapid 10-digit dialing never loses digits to spring-return overlap
                        activeHole = null
                        pulledDeg = 0f

                        if (commit) {
                            lastDialedDigit = digitToCommit
                            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                            currentOnDigit(digitToCommit)
                        }

                        returnJob?.cancel()
                        returnJob = scope.launch {
                            if (commit) {
                                val pulseDelay = (returnMs / pulses.coerceAtLeast(1)).toLong().coerceAtLeast(28L)
                                launch {
                                    repeat(pulses) {
                                        delay(pulseDelay)
                                        currentSoundEngine?.playReturnPulse()
                                    }
                                }
                            }
                            rotation.animateTo(
                                0f,
                                animationSpec = tween(returnMs, easing = FastOutSlowInEasing)
                            )
                            currentSoundEngine?.playHomeClunk()
                        }
                    }
                },
                onDragCancel = {
                    activeHole = null
                    pulledDeg = 0f
                    returnJob?.cancel()
                    returnJob = scope.launch {
                        rotation.animateTo(0f, animationSpec = tween(220, easing = FastOutSlowInEasing))
                    }
                }
            )
        }
    ) {
        val radius = size.minDimension / 2f
        val holeRingR = radius * 0.69f
        val holeR = radius * 0.128f

        // Outer smoked glass chassis ring & dark obsidian well
        drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFF202028), Color(0xFF0A0A0D))),
            radius = radius * 0.96f
        )
        drawCircle(
            color = Color(0x30FFFFFF),
            radius = radius * 0.96f,
            style = Stroke(width = 2.5f)
        )

        // Centered brushed-brass rotating finger wheel ring (cleanly envelopes [0.52r .. 0.88r])
        rotate(degrees = rotation.value) {
            // Subtle shadow under wheel
            drawCircle(
                color = Color(0x88000000),
                radius = radius * 0.70f,
                style = Stroke(width = radius * 0.38f)
            )
            drawCircle(
                brush = Brush.sweepGradient(
                    listOf(
                        Color(0xFF8A6525),
                        Color(0xFFE9CB82),
                        Color(0xFF9C722B),
                        Color(0xFFF6DF9F),
                        Color(0xFF6B4A18),
                        Color(0xFFD9B05F),
                        Color(0xFF8A6525)
                    )
                ),
                radius = radius * 0.70f,
                style = Stroke(width = radius * 0.36f)
            )
            // Outer & inner machined brass bevels
            drawCircle(
                color = Color(0x99F8E2A8),
                radius = radius * 0.88f,
                style = Stroke(width = 2.4f)
            )
            drawCircle(
                color = Color(0x803C2A0E),
                radius = radius * 0.52f,
                style = Stroke(width = 3f)
            )

            // Ten finger holes centered squarely inside the brass ring
            HOLES.forEach { hole ->
                val rad = Math.toRadians(hole.angleDeg.toDouble())
                val pos = Offset(
                    center.x + holeRingR * cos(rad).toFloat(),
                    center.y + holeRingR * sin(rad).toFloat()
                )
                drawCircle(color = Color(0xFF0A0A0E), radius = holeR, center = pos)
                drawCircle(
                    color = Color(0x99F5DB9C),
                    radius = holeR,
                    center = pos,
                    style = Stroke(width = 2.2f)
                )
            }
        }

        // Modern crisp geometric sans digits & exchange letters centered inside each resting hole
        val digitPaint = Paint().apply {
            isAntiAlias = true
            color = android.graphics.Color.parseColor("#F7F7FA")
            textAlign = Paint.Align.CENTER
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            textSize = radius * 0.145f
        }
        val letterPaint = Paint().apply {
            isAntiAlias = true
            color = android.graphics.Color.parseColor("#9C9CA8")
            textAlign = Paint.Align.CENTER
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            letterSpacing = 0.14f
            textSize = radius * 0.042f
        }

        HOLES.forEach { hole ->
            val rad = Math.toRadians(hole.angleDeg.toDouble())
            val pos = Offset(
                center.x + holeRingR * cos(rad).toFloat(),
                center.y + holeRingR * sin(rad).toFloat()
            )
            drawContext.canvas.nativeCanvas.drawText(
                hole.digit,
                pos.x,
                if (hole.letters.isEmpty()) pos.y + digitPaint.textSize * 0.35f else pos.y + digitPaint.textSize * 0.11f,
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

        // Stationary center machined champagne-brass bezel + glossy Obsidian glass dome
        drawCircle(
            brush = Brush.linearGradient(listOf(Color(0xFFF3DAA0), Color(0xFF7D5A22))),
            radius = radius * 0.435f
        )
        drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFF202028), Color(0xFF07070A))),
            radius = radius * 0.395f
        )
        drawCircle(
            color = Color(0x28FFFFFF),
            radius = radius * 0.395f,
            style = Stroke(width = 1.2f)
        )

        val titlePaint = Paint().apply {
            isAntiAlias = true
            color = android.graphics.Color.parseColor("#F5F5F7")
            textAlign = Paint.Align.CENTER
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            letterSpacing = 0.01f
            textSize = radius * 0.102f
        }
        val subPaint = Paint().apply {
            isAntiAlias = true
            color = android.graphics.Color.parseColor("#A6A6B2")
            textAlign = Paint.Align.CENTER
            typeface = Typeface.create("sans-serif", Typeface.NORMAL)
            letterSpacing = 0.16f
            textSize = radius * 0.044f
        }
        val accentPaint = Paint().apply {
            isAntiAlias = true
            color = android.graphics.Color.parseColor("#E8CD8E")
            textAlign = Paint.Align.CENTER
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            letterSpacing = 0.15f
            textSize = radius * 0.046f
        }
        drawContext.canvas.nativeCanvas.drawText("+91 · INDIA", center.x, center.y - radius * 0.10f, subPaint)
        drawContext.canvas.nativeCanvas.drawText("Rotary dail", center.x, center.y + radius * 0.038f, titlePaint)
        drawContext.canvas.nativeCanvas.drawText(
            activeHole?.let { "DIAL · ${it.digit}" }
                ?: lastDialedDigit?.let { "ENTERED · $it" }
                ?: carrierLabel.uppercase(),
            center.x,
            center.y + radius * 0.155f,
            accentPaint
        )

        // Curved brass finger stop claw cleanly anchored at 4 o'clock outer rim
        val sRad = Math.toRadians((STOP_DEG + 4f).toDouble())
        val outerP = Offset(
            center.x + radius * 0.90f * cos(sRad).toFloat(),
            center.y + radius * 0.90f * sin(sRad).toFloat()
        )
        val tipP = Offset(
            center.x + radius * 0.56f * cos(sRad + 0.10).toFloat(),
            center.y + radius * 0.56f * sin(sRad + 0.10).toFloat()
        )
        val baseP = Offset(
            center.x + radius * 0.90f * cos(sRad + 0.22).toFloat(),
            center.y + radius * 0.90f * sin(sRad + 0.22).toFloat()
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
        drawPath(
            path = claw,
            color = Color(0x993E280B),
            style = Stroke(width = 1.6f)
        )
    }
}
