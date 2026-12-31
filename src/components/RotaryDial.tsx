import React, { useCallback, useEffect, useRef, useState } from 'react';
import { rotaryAudio } from '../audio/rotaryAudio';

interface DialHoleSpec {
  digit: string;
  letters: string;
  angleDeg: number; // Screen coords: 0 = 3 o'clock, + clockwise
  maxPullDeg: number;
  pulses: number;
}

const FINGER_STOP_DEG = 30;
const HOLE_STEP_DEG = 28.5;

const DIAL_HOLES: DialHoleSpec[] = [
  { digit: '1', letters: '', angleDeg: -28, maxPullDeg: FINGER_STOP_DEG - -28, pulses: 1 },
  { digit: '2', letters: 'ABC', angleDeg: -28 - HOLE_STEP_DEG * 1, maxPullDeg: FINGER_STOP_DEG - (-28 - HOLE_STEP_DEG * 1), pulses: 2 },
  { digit: '3', letters: 'DEF', angleDeg: -28 - HOLE_STEP_DEG * 2, maxPullDeg: FINGER_STOP_DEG - (-28 - HOLE_STEP_DEG * 2), pulses: 3 },
  { digit: '4', letters: 'GHI', angleDeg: -28 - HOLE_STEP_DEG * 3, maxPullDeg: FINGER_STOP_DEG - (-28 - HOLE_STEP_DEG * 3), pulses: 4 },
  { digit: '5', letters: 'JKL', angleDeg: -28 - HOLE_STEP_DEG * 4, maxPullDeg: FINGER_STOP_DEG - (-28 - HOLE_STEP_DEG * 4), pulses: 5 },
  { digit: '6', letters: 'MNO', angleDeg: -28 - HOLE_STEP_DEG * 5, maxPullDeg: FINGER_STOP_DEG - (-28 - HOLE_STEP_DEG * 5), pulses: 6 },
  { digit: '7', letters: 'PRS', angleDeg: -28 - HOLE_STEP_DEG * 6, maxPullDeg: FINGER_STOP_DEG - (-28 - HOLE_STEP_DEG * 6), pulses: 7 },
  { digit: '8', letters: 'TUV', angleDeg: -28 - HOLE_STEP_DEG * 7, maxPullDeg: FINGER_STOP_DEG - (-28 - HOLE_STEP_DEG * 7), pulses: 8 },
  { digit: '9', letters: 'WXY', angleDeg: -28 - HOLE_STEP_DEG * 8, maxPullDeg: FINGER_STOP_DEG - (-28 - HOLE_STEP_DEG * 8), pulses: 9 },
  { digit: '0', letters: 'OPR', angleDeg: -28 - HOLE_STEP_DEG * 9, maxPullDeg: FINGER_STOP_DEG - (-28 - HOLE_STEP_DEG * 9), pulses: 10 },
];

const VIEWBOX = 360;
const CENTER = VIEWBOX / 2;
const OUTER_RING_R = 166;
const WHEEL_R = 156;
const HOLE_RING_R = 118;
const HOLE_R = 24.5;
const CENTER_COLLAR_R = 72;
const CENTER_LEATHER_R = 64;
const WHEEL_SCREWS = [30, 150, 270];

function getPolar(r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: CENTER + r * Math.cos(rad), y: CENTER + r * Math.sin(rad) };
}

interface RotaryDialProps {
  onDigitDialed: (digit: string) => void;
  volume: number;
  muteEffects: boolean;
  dialSpeed: number;
  vibrateOnDial: boolean;
  hapticFeedback: boolean;
  batterySaver: boolean;
  carrierLabel: string;
}

export const RotaryDial: React.FC<RotaryDialProps> = ({
  onDigitDialed,
  volume,
  muteEffects,
  dialSpeed,
  vibrateOnDial,
  hapticFeedback,
  batterySaver,
  carrierLabel,
}) => {
  const dialRef = useRef<SVGSVGElement | null>(null);
  const wheelGroupRef = useRef<SVGGElement | null>(null);
  const rotationRef = useRef(0);
  const [activeDigit, setActiveDigit] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const effectiveVol = muteEffects ? 0 : volume;
  const volRef = useRef(effectiveVol);
  volRef.current = effectiveVol;

  const isReturningRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const lastMoveSoundTsRef = useRef(0);

  const dragStateRef = useRef<{
    hole: DialHoleSpec;
    lastAngle: number;
    lastTime: number;
    accumulated: number;
    lastClickStep: number;
    hitStop: boolean;
    pointerId: number;
  } | null>(null);

  const applyWheelRotation = useCallback((deg: number) => {
    rotationRef.current = deg;
    if (wheelGroupRef.current) {
      wheelGroupRef.current.setAttribute('transform', `rotate(${deg.toFixed(3)} ${CENTER} ${CENTER})`);
    }
  }, []);

  const triggerVibe = useCallback(
    (ms: number) => {
      if (!vibrateOnDial && !hapticFeedback) return;
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    },
    [vibrateOnDial, hapticFeedback]
  );

  const cancelAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    rotaryAudio.stopSpringWhir();
  }, []);

  useEffect(() => () => cancelAnimation(), [cancelAnimation]);

  const animateReturn = useCallback(
    (fromAngle: number, hole: DialHoleSpec, commitDigit: boolean) => {
      cancelAnimation();
      isReturningRef.current = true;

      const safeSpeed = Math.max(0.55, Math.min(1.6, dialSpeed));
      const cruiseDegPerSec = 285 * safeSpeed;
      const durationMs = Math.max(190, (fromAngle / cruiseDegPerSec) * 1000 + 85);
      const startTime = performance.now();

      const totalPulses = commitDigit
        ? hole.pulses
        : Math.max(0, Math.floor(fromAngle / HOLE_STEP_DEG));
      let firedPulses = 0;

      if (fromAngle > 18) rotaryAudio.startSpringWhir(volRef.current, safeSpeed);

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        let progress: number;
        let speedNorm: number;

        if (batterySaver) {
          progress = t;
          speedNorm = 1;
        } else if (t < 0.14) {
          const u = t / 0.14;
          progress = 0.09 * u * u;
          speedNorm = 0.3 + 0.7 * u;
        } else if (t < 0.88) {
          const u = (t - 0.14) / 0.74;
          progress = 0.09 + 0.82 * u;
          speedNorm = 1;
        } else {
          const u = (t - 0.88) / 0.12;
          progress = 0.91 + 0.09 * (1 - (1 - u) * (1 - u));
          speedNorm = Math.max(0.08, 1 - u * 0.9);
        }

        applyWheelRotation(fromAngle * (1 - progress));
        rotaryAudio.updateSpringWhir(speedNorm, volRef.current);

        if (totalPulses > 0 && t >= 0.09) {
          const pulsePhase = Math.min(1, (t - 0.09) / 0.84);
          const expected = Math.floor(pulsePhase * totalPulses);
          if (expected > firedPulses) {
            firedPulses = expected;
            rotaryAudio.playReturnPulse(volRef.current);
            if (vibrateOnDial) triggerVibe(7);
          }
        }

        if (t < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          rotaryAudio.stopSpringWhir();
          applyWheelRotation(0);
          isReturningRef.current = false;
          setActiveDigit(null);
          rotaryAudio.playHomeClunk(volRef.current);
          if (commitDigit) {
            if (hapticFeedback) triggerVibe(16);
            onDigitDialed(hole.digit);
          }
        }
      };

      rafRef.current = requestAnimationFrame(step);
    },
    [applyWheelRotation, batterySaver, cancelAnimation, dialSpeed, hapticFeedback, onDigitDialed, triggerVibe, vibrateOnDial]
  );

  const triggerAutoDial = useCallback(
    (hole: DialHoleSpec) => {
      if (dragStateRef.current) return;
      if (isReturningRef.current) {
        cancelAnimation();
        applyWheelRotation(0);
        isReturningRef.current = false;
      }

      setActiveDigit(hole.digit);
      const target = hole.maxPullDeg;
      const windMs = Math.max(150, (target / (620 * Math.max(0.65, dialSpeed))) * 1000);
      const startTime = performance.now();
      let lastClick = 0;

      const windStep = (now: number) => {
        const t = Math.min(1, (now - startTime) / windMs);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const angle = target * eased;
        applyWheelRotation(angle);

        const clickIdx = Math.floor(angle / 26);
        if (clickIdx > lastClick) {
          lastClick = clickIdx;
          rotaryAudio.playWindClick(volRef.current * 0.72);
        }

        if (t < 1) {
          rafRef.current = requestAnimationFrame(windStep);
        } else {
          rotaryAudio.playStopHit(volRef.current);
          animateReturn(target, hole, true);
        }
      };
      rafRef.current = requestAnimationFrame(windStep);
    },
    [animateReturn, applyWheelRotation, cancelAnimation, dialSpeed]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        const hole = DIAL_HOLES.find((h) => h.digit === e.key);
        if (hole) triggerAutoDial(hole);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerAutoDial]);

  const getPointerAngleDeg = (clientX: number, clientY: number) => {
    const svg = dialRef.current;
    if (!svg) return 0;
    const rect = svg.getBoundingClientRect();
    return (
      (Math.atan2(clientY - (rect.top + rect.height / 2), clientX - (rect.left + rect.width / 2)) * 180) /
      Math.PI
    );
  };

  const handleHolePointerDown = (hole: DialHoleSpec, e: React.PointerEvent<SVGCircleElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (isReturningRef.current) {
      if (rotationRef.current > 36) return;
      cancelAnimation();
      applyWheelRotation(0);
      isReturningRef.current = false;
    }

    const angle = getPointerAngleDeg(e.clientX, e.clientY);
    dragStateRef.current = {
      hole,
      lastAngle: angle,
      lastTime: performance.now(),
      accumulated: 0,
      lastClickStep: 0,
      hitStop: false,
      pointerId: e.pointerId,
    };
    setActiveDigit(hole.digit);
    setIsDragging(true);
    dialRef.current?.setPointerCapture(e.pointerId);
    rotaryAudio.playWindClick(volRef.current * 0.55);
    if (hapticFeedback) triggerVibe(9);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const st = dragStateRef.current;
    if (!st || e.pointerId !== st.pointerId) return;

    const now = performance.now();
    const dt = Math.max(8, now - st.lastTime);
    const currentAngle = getPointerAngleDeg(e.clientX, e.clientY);
    let delta = currentAngle - st.lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    st.lastAngle = currentAngle;
    st.lastTime = now;

    const next = Math.max(0, Math.min(st.hole.maxPullDeg, st.accumulated + delta));
    const moved = Math.abs(next - st.accumulated);
    st.accumulated = next;
    applyWheelRotation(next);

    if (moved > 0.8 && now - lastMoveSoundTsRef.current > 46) {
      lastMoveSoundTsRef.current = now;
      const speedNorm = Math.min(1, moved / dt / 0.45);
      rotaryAudio.playFingerMove(speedNorm, volRef.current * 0.85);
    }

    const step = Math.floor(next / 24);
    if (step !== st.lastClickStep && step > 0) {
      st.lastClickStep = step;
      rotaryAudio.playWindClick(volRef.current);
      if (vibrateOnDial) triggerVibe(6);
    }

    if (next >= st.hole.maxPullDeg - 1.5 && !st.hitStop) {
      st.hitStop = true;
      rotaryAudio.playStopHit(volRef.current);
      if (hapticFeedback) triggerVibe(16);
    } else if (next < st.hole.maxPullDeg - 6) {
      st.hitStop = false;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const st = dragStateRef.current;
    if (!st) return;
    dragStateRef.current = null;
    setIsDragging(false);
    try {
      dialRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // already released
    }

    if (st.accumulated < 7) {
      triggerAutoDial(st.hole);
      return;
    }
    animateReturn(st.accumulated, st.hole, st.accumulated >= st.hole.maxPullDeg * 0.72);
  };

  const stopOuter = getPolar(OUTER_RING_R - 1, FINGER_STOP_DEG + 1);
  const stopShoulder = getPolar(OUTER_RING_R - 12, FINGER_STOP_DEG + 15.5);
  const stopTip = getPolar(HOLE_RING_R - 17, FINGER_STOP_DEG + 10.5);
  const stopInner = getPolar(HOLE_RING_R - 21, FINGER_STOP_DEG + 2.5);
  const stopBase = getPolar(OUTER_RING_R - 1, FINGER_STOP_DEG + 14.5);

  return (
    <div className="relative flex flex-col items-center select-none touch-none">
      {/* Frosted Brass Glass Outer Mounting Ring */}
      <div
        className="relative rounded-full p-[10px] glass-panel"
        style={{
          width: 'min(86vw, 344px)',
          height: 'min(86vw, 344px)',
          boxShadow:
            'inset 0 2px 3px rgba(255,235,190,0.34), inset 0 -4px 10px rgba(18,10,4,0.82), 0 24px 44px -10px rgba(0,0,0,0.78)',
        }}
      >
        <div
          className="relative h-full w-full overflow-hidden rounded-full"
          style={{
            boxShadow: 'inset 0 8px 20px rgba(0,0,0,0.92), inset 0 1px 0 rgba(255,255,255,0.12)',
            background: '#08080a',
          }}
        >
          <svg
            ref={dialRef}
            viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
            className={`block h-full w-full ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            role="application"
            aria-label="Antique rotary telephone dial. Drag any finger hole clockwise to the brass stop or type 0 to 9."
          >
            <defs>
              {/* Perfectly centered lathe-turned honey brushed-brass photo scaled tightly inside the slate edge */}
              <pattern id="warmBrassWheel" patternUnits="userSpaceOnUse" width={VIEWBOX} height={VIEWBOX}>
                <image
                  href="/src/assets/images/warm_brass_dial_plate_1798740374570.jpg"
                  x={CENTER - WHEEL_R * 1.2}
                  y={CENTER - WHEEL_R * 1.2}
                  width={WHEEL_R * 2.4}
                  height={WHEEL_R * 2.4}
                  preserveAspectRatio="xMidYMid slice"
                />
              </pattern>

              {/* Glossy black Bakelite texture for the stationary center medallion */}
              <pattern id="tanLeatherCenter" patternUnits="userSpaceOnUse" width={VIEWBOX} height={VIEWBOX}>
                <image
                  href="/src/assets/images/bakelite_chassis_texture_1798723490233.jpg"
                  x={CENTER - CENTER_LEATHER_R}
                  y={CENTER - CENTER_LEATHER_R}
                  width={CENTER_LEATHER_R * 2}
                  height={CENTER_LEATHER_R * 2}
                  preserveAspectRatio="xMidYMid slice"
                />
              </pattern>

              <radialGradient id="creamEnamelRing" cx="44%" cy="32%" r="72%">
                <stop offset="0%" stopColor="#1e1e24" />
                <stop offset="60%" stopColor="#111115" />
                <stop offset="100%" stopColor="#070709" />
              </radialGradient>

              <linearGradient id="brassBevelStop" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fbe9bc" />
                <stop offset="38%" stopColor="#c7933b" />
                <stop offset="72%" stopColor="#6a4513" />
                <stop offset="100%" stopColor="#e4ba67" />
              </linearGradient>

              <linearGradient id="leatherCenterShade" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgba(255,224,180,0.08)" />
                <stop offset="55%" stopColor="rgba(24,12,4,0.34)" />
                <stop offset="100%" stopColor="rgba(16,8,2,0.68)" />
              </linearGradient>

              <mask id="teakWheelPiercedMask">
                <rect x="0" y="0" width={VIEWBOX} height={VIEWBOX} fill="black" />
                <circle cx={CENTER} cy={CENTER} r={WHEEL_R} fill="white" />
                <circle cx={CENTER} cy={CENTER} r={CENTER_COLLAR_R - 2} fill="black" />
                {DIAL_HOLES.map((hole) => {
                  const pos = getPolar(HOLE_RING_R, hole.angleDeg);
                  return <circle key={hole.digit} cx={pos.x} cy={pos.y} r={HOLE_R} fill="black" />;
                })}
              </mask>

              <filter id="wheelShadow" x="-15%" y="-15%" width="130%" height="130%">
                <feDropShadow dx="1" dy="4" stdDeviation="4" floodColor="#000000" floodOpacity="0.72" />
              </filter>

              <filter id="stopShadow" x="-30%" y="-30%" width="170%" height="170%">
                <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#000000" floodOpacity="0.82" />
              </filter>

              <filter id="centerShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000000" floodOpacity="0.85" />
              </filter>
            </defs>

            {/* Layer 1: Stationary Aged Cream Enamel Number Plate */}
            <circle cx={CENTER} cy={CENTER} r={OUTER_RING_R} fill="url(#creamEnamelRing)" />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={OUTER_RING_R - 2.5}
              fill="none"
              stroke="rgba(68,42,16,0.36)"
              strokeWidth="1.6"
            />

            {DIAL_HOLES.map((hole) => {
              const p = getPolar(HOLE_RING_R, hole.angleDeg);
              const isSelected = activeDigit === hole.digit;
              return (
                <g key={`insert-${hole.digit}`}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={HOLE_R - 1}
                    fill={isSelected ? 'rgba(228,199,136,0.22)' : 'rgba(255,255,255,0.06)'}
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth="0.9"
                  />
                  <text
                    x={p.x}
                    y={hole.letters ? p.y - 1.5 : p.y + 8.5}
                    textAnchor="middle"
                    fill="#f4f4f6"
                    style={{
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      fontSize: '29px',
                      fontWeight: 700,
                      filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.9))',
                    }}
                  >
                    {hole.digit}
                  </text>
                  {hole.letters && (
                    <text
                      x={p.x}
                      y={p.y + 13}
                      textAnchor="middle"
                      fill="#b8b8c2"
                      style={{
                        fontFamily: "'Source Serif 4', Georgia, serif",
                        fontSize: '8px',
                        fontWeight: 600,
                        letterSpacing: '0.13em',
                      }}
                    >
                      {hole.letters}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Layer 2: Rotating Pierced Satin Honey-Brass Wheel */}
            <g ref={wheelGroupRef} filter="url(#wheelShadow)">
              <circle
                cx={CENTER}
                cy={CENTER}
                r={WHEEL_R}
                fill="url(#warmBrassWheel)"
                mask="url(#teakWheelPiercedMask)"
              />
              <circle
                cx={CENTER}
                cy={CENTER}
                r={WHEEL_R - 1.2}
                fill="none"
                stroke="rgba(255,235,185,0.5)"
                strokeWidth="2"
              />
              <circle
                cx={CENTER}
                cy={CENTER}
                r={WHEEL_R - 3.6}
                fill="none"
                stroke="rgba(42,24,6,0.65)"
                strokeWidth="1.2"
              />

              {DIAL_HOLES.map((hole) => {
                const pos = getPolar(HOLE_RING_R, hole.angleDeg);
                return (
                  <g key={`hole-${hole.digit}`}>
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={HOLE_R + 1.4}
                      fill="none"
                      stroke="rgba(255,235,182,0.48)"
                      strokeWidth="1.3"
                    />
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={HOLE_R}
                      fill="rgba(0,0,0,0.01)"
                      stroke="rgba(24,13,3,0.88)"
                      strokeWidth="2.5"
                    />
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={HOLE_R + 3.5}
                      fill="rgba(0,0,0,0.001)"
                      className={isDragging ? 'cursor-grabbing' : 'cursor-grab'}
                      onPointerDown={(e) => handleHolePointerDown(hole, e)}
                      aria-label={`Dial ${hole.digit}${hole.letters ? ` ${hole.letters}` : ''}`}
                    />
                  </g>
                );
              })}

              {WHEEL_SCREWS.map((a) => {
                const s = getPolar(CENTER_COLLAR_R + 9, a);
                return (
                  <g key={`screw-${a}`}>
                    <circle cx={s.x} cy={s.y} r="3.2" fill="#4f330f" stroke="#edd08b" strokeWidth="0.7" />
                    <line
                      x1={s.x - 2.1}
                      y1={s.y - 1}
                      x2={s.x + 2.1}
                      y2={s.y + 1}
                      stroke="#1a0e03"
                      strokeWidth="1"
                    />
                  </g>
                );
              })}
            </g>

            {/* Layer 3: Stationary Dark Tan Leather Center Medallion + Machined Brass Collar */}
            <g filter="url(#centerShadow)" pointerEvents="none">
              <circle cx={CENTER} cy={CENTER} r={CENTER_COLLAR_R} fill="url(#brassBevelStop)" />
              <circle cx={CENTER} cy={CENTER} r={CENTER_LEATHER_R} fill="url(#tanLeatherCenter)" />
              <circle cx={CENTER} cy={CENTER} r={CENTER_LEATHER_R} fill="url(#leatherCenterShade)" />
              <circle
                cx={CENTER}
                cy={CENTER}
                r={CENTER_LEATHER_R - 4.5}
                fill="none"
                stroke="rgba(232,190,110,0.52)"
                strokeWidth="0.85"
                strokeDasharray="3 2.5"
              />
              <text
                x={CENTER}
                y={CENTER - 13}
                textAnchor="middle"
                fill="#ebd09a"
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: '7.5px',
                  fontWeight: 500,
                  letterSpacing: '0.18em',
                }}
              >
                +91 · INDIA
              </text>
              <text
                x={CENTER}
                y={CENTER + 8}
                textAnchor="middle"
                fill="#f8ecd2"
                style={{
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  fontSize: '19.5px',
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.85))',
                }}
              >
                Rotary dail
              </text>
              <line
                x1={CENTER - 24}
                y1={CENTER + 17}
                x2={CENTER + 24}
                y2={CENTER + 17}
                stroke="rgba(232,190,110,0.45)"
                strokeWidth="0.7"
              />
              <text
                x={CENTER}
                y={CENTER + 31}
                textAnchor="middle"
                fill={activeDigit !== null ? '#f8d786' : '#d8ba86'}
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: '8.2px',
                  fontWeight: 500,
                  letterSpacing: '0.1em',
                }}
              >
                {activeDigit !== null ? `DIAL · ${activeDigit}` : carrierLabel.toUpperCase()}
              </text>
            </g>

            {/* Layer 4: Stationary Curved Brushed-Brass Finger Stop Claw */}
            <g filter="url(#stopShadow)" pointerEvents="none">
              <path
                d={`M ${stopOuter.x} ${stopOuter.y} Q ${stopInner.x} ${stopInner.y} ${stopTip.x} ${stopTip.y} Q ${stopShoulder.x} ${stopShoulder.y} ${stopBase.x} ${stopBase.y} Z`}
                fill="url(#brassBevelStop)"
                stroke="#301c04"
                strokeWidth="1.25"
                strokeLinejoin="round"
              />
              <path
                d={`M ${stopOuter.x - 1} ${stopOuter.y + 1.5} Q ${stopInner.x} ${stopInner.y + 1} ${stopTip.x} ${stopTip.y}`}
                fill="none"
                stroke="rgba(255,248,224,0.78)"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
              <circle
                cx={(stopOuter.x + stopBase.x) / 2 - 4}
                cy={(stopOuter.y + stopBase.y) / 2 - 1}
                r="2.8"
                fill="#52340f"
                stroke="#f5db9c"
                strokeWidth="0.7"
              />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};
