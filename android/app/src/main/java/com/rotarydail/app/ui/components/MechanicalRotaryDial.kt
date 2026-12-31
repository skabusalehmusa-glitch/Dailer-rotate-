package com.rotarydail.app.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import kotlinx.coroutines.launch
import kotlin.math.*

private data class HoleDef(val digit: String, val angleDeg: Float, val maxPullDeg: Float)

private const val STOP_DEG = 30f
private const val STEP_DEG = 28.5f

private val HOLES = listOf("1", "2", "3", "4", "5", "6", "7", "8", "9", "0").mapIndexed { idx, d ->
    val angle = -28f - STEP_DEG * idx
    HoleDef(digit = d, angleDeg = angle, maxPullDeg = STOP_DEG - angle)
}

/**
 * Jetpack Compose mechanical rotary dial with clockwise angular drag,
 * curved brass finger stop clamp, spring-return Animatable, and haptic clicks.
 */
@Composable
fun MechanicalRotaryDial(
    modifier: Modifier = Modifier,
    onDigitDialed: (String) -> Unit
) {
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    val rotation = remember { Animatable(0f) }
    var activeHole by remember { mutableStateOf<HoleDef?>(null) }
    var lastAngle by remember { mutableFloatStateOf(0f) }

    Canvas(
        modifier = modifier.pointerInput(Unit) {
            val center = Offset(size.width / 2f, size.height / 2f)
            val holeRingRadius = size.minDimension * 0.34f
            val holeRadius = size.minDimension * 0.085f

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
                        hypot(start.x - hx, start.y - hy) <= holeRadius * 1.4f
                    }
                    lastAngle = Math.toDegrees(
                        atan2((start.y - center.y).toDouble(), (start.x - center.x).toDouble())
                    ).toFloat()
                },
                onDrag = { change, _ ->
                    val hole = activeHole ?: return@detectDragGestures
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
                    if ((next / 28f).toInt() != ((next - delta) / 28f).toInt()) {
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    }
                },
                onDragEnd = {
                    val hole = activeHole ?: return@detectDragGestures
                    val pulled = rotation.value
                    val commit = pulled >= hole.maxPullDeg * 0.72f
                    val returnMs = ((pulled / 275f) * 1000f).toInt().coerceAtLeast(180)
                    scope.launch {
                        rotation.animateTo(0f, animationSpec = tween(returnMs))
                        if (commit) {
                            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                            onDigitDialed(hole.digit)
                        }
                        activeHole = null
                    }
                }
            )
        }
    ) {
        val radius = size.minDimension / 2f
        val holeRingR = radius * 0.68f
        val holeR = radius * 0.145f

        // Brass outer ring & ivory backplate
        drawCircle(
            brush = Brush.radialGradient(listOf(Color(0xFFFBF3E0), Color(0xFFD5BE93))),
            radius = radius * 0.94f
        )

        // Rotating brass wheel
        rotate(degrees = rotation.value) {
            drawCircle(
                brush = Brush.radialGradient(listOf(Color(0xFFD7AD5B), Color(0xFF6B4817))),
                radius = radius * 0.87f
            )
            HOLES.forEach { hole ->
                val rad = Math.toRadians(hole.angleDeg.toDouble())
                val pos = Offset(
                    center.x + holeRingR * cos(rad).toFloat(),
                    center.y + holeRingR * sin(rad).toFloat()
                )
                drawCircle(color = Color(0xFFEDE0C3), radius = holeR, center = pos)
                drawCircle(color = Color(0xFF2B1C0E), radius = holeR, center = pos, style = androidx.compose.ui.graphics.drawscope.Stroke(width = 3f))
            }
        }

        // Center enamel medallion
        drawCircle(color = Color(0xFFB8842F), radius = radius * 0.44f)
        drawCircle(color = Color(0xFFF6ECDA), radius = radius * 0.40f)
    }
}
