import React, { useCallback, useEffect, useRef, useState } from 'react';
import { rotaryAudio } from '../audio/rotaryAudio';

interface DialHoleSpec {
  digit: string;
  letters: string;
  angleDeg: number; // Screen angle in degrees (0 = 3 o'clock, + clockwise)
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

const VIEWBOX = 340;
const CENTER = VIEWBOX / 2;
const OUTER_RING_R = 160;
const WHEEL_R = 148;
const HOLE_RING_R = 113;
const HOLE_R = 23.5;
const CENTER_MEDALLION_R = 72;

function degToRad(deg: number) {
  return (deg * Math.PI) / 180;
}

function getPolar(r: number, deg: number) {
  const rad = degToRad(deg);
  return { x: CENTER + r * Math.cos(rad), y: CENTER + r * Math.sin(rad) };
}

interface RotaryDialProps {
  onDigitDialed: (digit: string) => void;
  volume: number;
  dialSpeed: number;
  vibrateOnDial: boolean;
  hapticFeedback: boolean;
  batterySaver: boolean;
  lineLabel?: string;
}

export const RotaryDial: React.FC<RotaryDialProps> = ({
  onDigitDialed,
  volume,
  dialSpeed,
  vibrateOnDial,
  hapticFeedback,
  batterySaver,
  lineLabel = 'Rotary dail',
}) => {
  const dialRef = useRef<SVGSVGElement | null>(null);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [activeDigit, setActiveDigit] = useState<string | null>(null);
  const [isReturning, setIsReturning] = useState(false);

  const dragStateRef = useRef<{
    hole: DialHoleSpec;
    lastAngle: number;
    accumulated: number;
    lastClickStep: number;
    hitStop: boolean;
  } | null>(null);

  const rafRef = useRef<number | null>(null);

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
  }, []);

  useEffect(() => {
    return () => cancelAnimation();
  }, [cancelAnimation]);

  const animateReturn = useCallback(
    (fromAngle: number, hole: DialHoleSpec, commitDigit: boolean) => {
      cancelAnimation();
      setIsReturning(true);

      const safeSpeed = Math.max(0.55, Math.min(1.6, dialSpeed));
      // Authentic governor velocity ~ 275 deg/sec * dialSpeed
      const degPerSec = 275 * safeSpeed;
      const durationMs = Math.max(180, (fromAngle / degPerSec) * 1000);
      const startTime = performance.now();

      const totalPulses = commitDigit ? hole.pulses : Math.max(0, Math.floor(fromAngle / HOLE_STEP_DEG));
      let firedPulses = 0;

      const step = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / durationMs);
        // Slightly eased governor start & firm spring finish
        const eased = batterySaver ? t : 1 - Math.pow(1 - t, 1.35);
        const current = fromAngle * (1 - eased);
        setRotationDeg(current);

        if (totalPulses > 0) {
          const expectedPulses = Math.floor(t * totalPulses);
          if (expectedPulses > firedPulses) {
            firedPulses = expectedPulses;
            rotaryAudio.playReturnPulse(volume);
            if (vibrateOnDial) triggerVibe(8);
          }
        }

        if (t < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          setRotationDeg(0);
          setActiveDigit(null);
          setIsReturning(false);
          rotaryAudio.playHomeClunk(volume);
          if (commitDigit) {
            if (hapticFeedback) triggerVibe(18);
            onDigitDialed(hole.digit);
          }
        }
      };

      rafRef.current = requestAnimationFrame(step);
    },
    [batterySaver, cancelAnimation, dialSpeed, hapticFeedback, onDigitDialed, triggerVibe, vibrateOnDial, volume]
  );

  /** Auto-wind animation for keyboard input or quick-tap accessibility */
  const triggerAutoDial = useCallback(
    (hole: DialHoleSpec) => {
      if (isReturning || dragStateRef.current) return;
      cancelAnimation();
      setActiveDigit(hole.digit);
      const target = hole.maxPullDeg;
      const durationMs = Math.max(150, (target / (640 * Math.max(0.65, dialSpeed))) * 1000);
      const startTime = performance.now();
      let lastClick = 0;

      const windStep = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - t, 2);
        const angle = target * eased;
        setRotationDeg(angle);
        const clickIdx = Math.floor(angle / 28);
        if (clickIdx > lastClick) {
          lastClick = clickIdx;
          rotaryAudio.playWindClick(volume * 0.72);
        }
        if (t < 1) {
          rafRef.current = requestAnimationFrame(windStep);
        } else {
          rotaryAudio.playStopHit(volume);
          animateReturn(target, hole, true);
        }
      };
      rafRef.current = requestAnimationFrame(windStep);
    },
    [animateReturn, cancelAnimation, dialSpeed, isReturning, volume]
  );

  // Allow hardware keyboard 0-9 dialing when user isn't typing inside an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        const hole = DIAL_HOLES.find((h) => h.digit === e.key);
        if (hole) {
          triggerAutoDial(hole);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerAutoDial]);

  const getPointerAngleDeg = (clientX: number, clientY: number) => {
    const svg = dialRef.current;
    if (!svg) return 0;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  };

  const handleHolePointerDown = (hole: DialHoleSpec, e: React.PointerEvent<SVGCircleElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (isReturning) return;
    cancelAnimation();
    const angle = getPointerAngleDeg(e.clientX, e.clientY);
    dragStateRef.current = {
      hole,
      lastAngle: angle,
      accumulated: 0,
      lastClickStep: 0,
      hitStop: false,
    };
    setActiveDigit(hole.digit);
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    rotaryAudio.playWindClick(volume * 0.55);
    if (hapticFeedback) triggerVibe(10);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const st = dragStateRef.current;
    if (!st) return;

    const currentAngle = getPointerAngleDeg(e.clientX, e.clientY);
    let delta = currentAngle - st.lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    st.lastAngle = currentAngle;

    const next = Math.max(0, Math.min(st.hole.maxPullDeg, st.accumulated + delta));
    st.accumulated = next;
    setRotationDeg(next);

    const step = Math.floor(next / 24);
    if (step !== st.lastClickStep && step > 0) {
      st.lastClickStep = step;
      rotaryAudio.playWindClick(volume);
      if (vibrateOnDial) triggerVibe(6);
    }

    if (next >= st.hole.maxPullDeg - 1.5 && !st.hitStop) {
      st.hitStop = true;
      rotaryAudio.playStopHit(volume);
      if (hapticFeedback) triggerVibe(16);
    }
  };

  const handlePointerUp = () => {
    const st = dragStateRef.current;
    if (!st) return;
    dragStateRef.current = null;

    // A quick tap (< 6° drag) winds smoothly like a gentle push; otherwise requires >= 75% rotation
    if (st.accumulated < 6) {
      triggerAutoDial(st.hole);
      return;
    }

    const commit = st.accumulated >= st.hole.maxPullDeg * 0.72;
    animateReturn(st.accumulated, st.hole, commit);
  };

  // Finger stop claw geometry resting between 1 and 0
  const stopOuter = getPolar(OUTER_RING_R - 3, FINGER_STOP_DEG + 1.5);
  const stopTip = getPolar(HOLE_RING_R - 18, FINGER_STOP_DEG + 10);
  const stopInner = getPolar(HOLE_RING_R - 22, FINGER_STOP_DEG + 4);
  const stopSide = getPolar(OUTER_RING_R - 3, FINGER_STOP_DEG + 13);

  return (
    <div className="relative flex flex-col items-center select-none touch-none">
      {/* Recessed Bakelite mounting bezel ring */}
      <div
        className="relative rounded-full p-[9px] brass-bezel"
        style={{
          width: 'min(82vw, 334px)',
          height: 'min(82vw, 334px)',
        }}
      >
        <div
          className="relative h-full w-full rounded-full overflow-hidden"
          style={{
            boxShadow:
              'inset 0 6px 16px rgba(0,0,0,0.92), inset 0 -2px 6px rgba(255,220,160,0.22)',
            background: '#110d0a',
          }}
        >
          <svg
            ref={dialRef}
            viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
            className="h-full w-full block cursor-grab active:cursor-grabbing"
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            role="application"
            aria-label="Antique rotary telephone dial. Drag a number hole clockwise to the brass stop or press digits 0 to 9."
          >
            <defs>
              <radialGradient id="ivoryBackplate" cx="46%" cy="32%" r="72%">
                <stop offset="0%" stopColor="#fbf5e6" />
                <stop offset="56%" stopColor="#ede0c3" />
                <stop offset="86%" stopColor="#d8c39b" />
                <stop offset="100%" stopColor="#b99e6e" />
              </radialGradient>

              <radialGradient id="wheelBevelShade" cx="50%" cy="50%" r="50%">
                <stop offset="70%" stopColor="rgba(0,0,0,0)" />
                <stop offset="91%" stopColor="rgba(255,228,175,0.18)" />
                <stop offset="100%" stopColor="rgba(0,0,0,0.68)" />
              </radialGradient>

              <linearGradient id="brassStopMetal" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f8e5b2" />
                <stop offset="38%" stopColor="#c9953b" />
                <stop offset="70%" stopColor="#7b5218" />
                <stop offset="100%" stopColor="#dfb462" />
              </linearGradient>

              <linearGradient id="centerRingGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#f2d692" />
                <stop offset="45%" stopColor="#b8842f" />
                <stop offset="100%" stopColor="#5e3e12" />
              </linearGradient>

              <radialGradient id="centerCardFace" cx="45%" cy="28%" r="75%">
                <stop offset="0%" stopColor="#fff9ec" />
                <stop offset="68%" stopColor="#ecdfc2" />
                <stop offset="100%" stopColor="#cbb181" />
              </radialGradient>

              <pattern id="brassPhotoPattern" patternUnits="userSpaceOnUse" width={VIEWBOX} height={VIEWBOX}>
                <image
                  href="/src/assets/images/brushed_brass_plate_1798723491604.jpg"
                  x="0"
                  y="0"
                  width={VIEWBOX}
                  height={VIEWBOX}
                  preserveAspectRatio="xMidYMid slice"
                />
              </pattern>

              {/* Real pierced circular holes through the brass wheel */}
              <mask id="rotaryWheelMask">
                <rect x="0" y="0" width={VIEWBOX} height={VIEWBOX} fill="black" />
                <circle cx={CENTER} cy={CENTER} r={WHEEL_R} fill="white" />
                <circle cx={CENTER} cy={CENTER} r={CENTER_MEDALLION_R - 2} fill="black" />
                {DIAL_HOLES.map((hole) => {
                  const pos = getPolar(HOLE_RING_R, hole.angleDeg);
                  return <circle key={hole.digit} cx={pos.x} cy={pos.y} r={HOLE_R} fill="black" />;
                })}
              </mask>

              <filter id="wheelDropShadow" x="-15%" y="-15%" width="130%" height="130%">
                <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#000000" floodOpacity="0.72" />
              </filter>

              <filter id="stopShadow" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow dx="1" dy="3" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.75" />
              </filter>
            </defs>

            {/* Layer 1: Stationary Cream Enamel Number Plate */}
            <circle cx={CENTER} cy={CENTER} r={OUTER_RING_R} fill="url(#ivoryBackplate)" />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={OUTER_RING_R - 2}
              fill="none"
              stroke="rgba(68, 44, 18, 0.35)"
              strokeWidth="2"
            />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={HOLE_RING_R + HOLE_R + 6}
              fill="none"
              stroke="rgba(105, 76, 36, 0.25)"
              strokeWidth="1"
            />

            {/* Engraved Digits and Exchange Letters */}
            {DIAL_HOLES.map((hole) => {
              const p = getPolar(HOLE_RING_R, hole.angleDeg);
              const isSelected = activeDigit === hole.digit;
              return (
                <g key={`label-${hole.digit}`}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={HOLE_R - 2}
                    fill={isSelected ? 'rgba(182, 132, 46, 0.26)' : 'rgba(248, 240, 222, 0.5)'}
                    stroke="rgba(96, 68, 32, 0.22)"
                    strokeWidth="0.75"
                  />
                  <text
                    x={p.x}
                    y={hole.letters ? p.y - 2 : p.y + 8}
                    textAnchor="middle"
                    fill="#1a120a"
                    style={{
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      fontSize: '27px',
                      fontWeight: 700,
                    }}
                  >
                    {hole.digit}
                  </text>
                  {hole.letters && (
                    <text
                      x={p.x}
                      y={p.y + 13}
                      textAnchor="middle"
                      fill="#513b21"
                      style={{
                        fontFamily: "'Source Serif 4', Georgia, serif",
                        fontSize: '8.5px',
                        fontWeight: 600,
                        letterSpacing: '0.12em',
                      }}
                    >
                      {hole.letters}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Layer 2: Rotating Pierced Brushed Brass Finger Wheel */}
            <g
              transform={`rotate(${rotationDeg.toFixed(2)} ${CENTER} ${CENTER})`}
              filter="url(#wheelDropShadow)"
            >
              {/* Main brass body with masked holes */}
              <circle
                cx={CENTER}
                cy={CENTER}
                r={WHEEL_R}
                fill="url(#brassPhotoPattern)"
                mask="url(#rotaryWheelMask)"
              />
              {/* Metallic sheen overlay */}
              <circle
                cx={CENTER}
                cy={CENTER}
                r={WHEEL_R}
                fill="url(#wheelBevelShade)"
                mask="url(#rotaryWheelMask)"
              />
              {/* Golden specular rim */}
              <circle
                cx={CENTER}
                cy={CENTER}
                r={WHEEL_R - 1}
                fill="none"
                stroke="rgba(255, 228, 165, 0.42)"
                strokeWidth="1.6"
              />
              {/* Beveled chamfer rings around each finger hole */}
              {DIAL_HOLES.map((hole) => {
                const pos = getPolar(HOLE_RING_R, hole.angleDeg);
                return (
                  <g key={`hole-${hole.digit}`}>
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={HOLE_R}
                      fill="rgba(0,0,0,0.01)"
                      stroke="rgba(255, 232, 178, 0.62)"
                      strokeWidth="1.8"
                    />
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={HOLE_R - 1.5}
                      fill="rgba(0,0,0,0.01)"
                      stroke="rgba(28, 16, 6, 0.85)"
                      strokeWidth="1.6"
                      className="cursor-grab active:cursor-grabbing"
                      onPointerDown={(e) => handleHolePointerDown(hole, e)}
                      aria-label={`Dial ${hole.digit}`}
                    />
                  </g>
                );
              })}
              {/* Fine outer ratchet screws */}
              {[15, 135, 255].map((a) => {
                const s = getPolar(CENTER_MEDALLION_R + 7, a);
                return (
                  <circle
                    key={`screw-${a}`}
                    cx={s.x}
                    cy={s.y}
                    r="2.4"
                    fill="#3a270d"
                    stroke="#d9b263"
                    strokeWidth="0.6"
                  />
                );
              })}
            </g>

            {/* Layer 3: Stationary Central Brass & Enamel Label Card */}
            <circle
              cx={CENTER}
              cy={CENTER}
              r={CENTER_MEDALLION_R + 3}
              fill="url(#centerRingGrad)"
              filter="url(#stopShadow)"
            />
            <circle cx={CENTER} cy={CENTER} r={CENTER_MEDALLION_R - 4} fill="url(#centerCardFace)" />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={CENTER_MEDALLION_R - 9}
              fill="none"
              stroke="rgba(122, 86, 30, 0.55)"
              strokeWidth="0.9"
            />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={CENTER_MEDALLION_R - 12}
              fill="none"
              stroke="rgba(122, 86, 30, 0.25)"
              strokeWidth="0.6"
            />
            <text
              x={CENTER}
              y={CENTER - 13}
              textAnchor="middle"
              fill="#5d4219"
              style={{
                fontFamily: "'Source Serif 4', Georgia, serif",
                fontSize: '7.5px',
                fontWeight: 600,
                letterSpacing: '0.24em',
              }}
            >
              MODEL 302
            </text>
            <text
              x={CENTER}
              y={CENTER + 8}
              textAnchor="middle"
              fill="#1e150d"
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: '18.5px',
                fontWeight: 700,
                letterSpacing: '0.06em',
              }}
            >
              {lineLabel}
            </text>
            <line
              x1={CENTER - 26}
              y1={CENTER + 17}
              x2={CENTER + 26}
              y2={CENTER + 17}
              stroke="rgba(122, 86, 30, 0.48)"
              strokeWidth="0.7"
            />
            <text
              x={CENTER}
              y={CENTER + 31}
              textAnchor="middle"
              fill="#624927"
              style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: '8px',
                fontWeight: 500,
                letterSpacing: '0.06em',
              }}
            >
              {activeDigit !== null ? `DIAL · ${activeDigit}` : 'ROTARY · SIM'}
            </text>

            {/* Layer 4: Stationary Curved Brass Finger-Stop Claw */}
            <g filter="url(#stopShadow)" pointerEvents="none">
              <path
                d={`M ${stopOuter.x} ${stopOuter.y} Q ${stopInner.x} ${stopInner.y} ${stopTip.x} ${stopTip.y} L ${stopSide.x} ${stopSide.y} Z`}
                fill="url(#brassStopMetal)"
                stroke="#3a2308"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              {/* Specular ridge highlight along claw */}
              <path
                d={`M ${stopOuter.x - 1} ${stopOuter.y + 1} Q ${stopInner.x} ${stopInner.y + 1} ${stopTip.x} ${stopTip.y}`}
                fill="none"
                stroke="rgba(255, 248, 224, 0.72)"
                strokeWidth="1.1"
              />
              {/* Base rivet on finger stop */}
              <circle
                cx={(stopOuter.x + stopSide.x) / 2 - 4}
                cy={(stopOuter.y + stopSide.y) / 2 - 1}
                r="2.4"
                fill="#5e3e12"
                stroke="#f0d391"
                strokeWidth="0.6"
              />
            </g>
          </svg>
        </div>
      </div>

      <p className="mt-2.5 text-[11px] tracking-[0.06em] text-amber-100/60 dark:text-amber-200/55">
        Drag clockwise to the brass stop · tap or type 0–9
      </p>
    </div>
  );
};
