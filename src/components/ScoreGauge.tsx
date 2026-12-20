import { useEffect, useRef, useState } from 'react';
import { bandInfo, type BandKey } from '../lib/score';

interface ScoreGaugeProps {
  score: number;
  band: BandKey;
}

const START_ANGLE = 150;
const SWEEP_ANGLE = 240;
const RADIUS = 96;
const CENTER_X = 130;
const CENTER_Y = 128;

function polar(angleDegrees: number, radius = RADIUS): { x: number; y: number } {
  const radians = (angleDegrees * Math.PI) / 180;
  return {
    x: CENTER_X + radius * Math.cos(radians),
    y: CENTER_Y + radius * Math.sin(radians),
  };
}

const START = polar(START_ANGLE);
const END = polar(START_ANGLE + SWEEP_ANGLE);
const ARC_PATH = `M ${START.x.toFixed(2)} ${START.y.toFixed(2)} A ${RADIUS} ${RADIUS} 0 1 1 ${END.x.toFixed(2)} ${END.y.toFixed(2)}`;

function useAnimatedScore(target: number, duration = 950): number {
  const [display, setDisplay] = useState(0);
  const currentRef = useRef(0);

  useEffect(() => {
    const reduceMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      currentRef.current = target;
      setDisplay(target);
      return;
    }

    const from = currentRef.current;
    let frame = 0;
    let startTime: number | null = null;

    const tick = (now: number) => {
      if (startTime === null) startTime = now;
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (target - from) * eased;
      currentRef.current = next;
      setDisplay(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return display;
}

export function ScoreGauge({ score, band }: ScoreGaugeProps) {
  const animated = useAnimatedScore(score);
  const clamped = Math.max(0, Math.min(100, animated));
  const info = bandInfo(band);
  const progress = Math.max(clamped, 0.01);
  const angle = START_ANGLE + (SWEEP_ANGLE * clamped) / 100;
  const knob = polar(angle);

  return (
    <div className={`gauge tone-${band}`}>
      <svg
        className="gauge__svg"
        viewBox="0 0 260 192"
        role="img"
        aria-label={`SkyScore ${score} out of 100 — ${info.label}. ${info.blurb}.`}
      >
        <defs>
          <linearGradient id="scoreGradient" gradientUnits="userSpaceOnUse" x1="40" y1="178" x2="222" y2="178">
            <stop offset="0%" stopColor="#FF6B57" />
            <stop offset="34%" stopColor="#FFB648" />
            <stop offset="65%" stopColor="#E4E45B" />
            <stop offset="86%" stopColor="#A9E36A" />
            <stop offset="100%" stopColor="#59D18B" />
          </linearGradient>
        </defs>

        <path d={ARC_PATH} pathLength={100} className="gauge__track" />
        <path d={ARC_PATH} pathLength={100} strokeDasharray={`${progress} 100`} className="gauge__progress" />

        <circle cx={START.x} cy={START.y} r="2.2" className="gauge__limit-dot" />
        <circle cx={END.x} cy={END.y} r="2.2" className="gauge__limit-dot" />

        <g className="gauge__knob">
          <circle cx={knob.x} cy={knob.y} r="10" className="gauge__knob-outer" />
          <circle cx={knob.x} cy={knob.y} r="4.2" className="gauge__knob-inner" />
        </g>

        <text x="34" y="186" textAnchor="middle" className="gauge__limit">
          0
        </text>
        <text x="226" y="186" textAnchor="middle" className="gauge__limit">
          100
        </text>

        <text x="130" y="134" textAnchor="middle" className="gauge__number">
          {Math.round(clamped)}
        </text>
        <text x="130" y="158" textAnchor="middle" className="gauge__denom">
          out of 100
        </text>
      </svg>
    </div>
  );
}
