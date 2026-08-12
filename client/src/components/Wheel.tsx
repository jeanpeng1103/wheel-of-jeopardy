import { useEffect, useRef, useState, type TransitionEvent } from 'react';
import type { WheelSector } from '../game/types';
import { sectorColor } from '../../../server/game/wheel';
import './Wheel.css';

interface WheelProps {
  sectors: WheelSector[];
  spinning: boolean;
  lastSpinIndex?: number;
  onSpin: () => void;
  canSpin: boolean;
}

function wrapLabel(label: string): string[] {
  const words = label.split(' ');
  if (words.length === 1 || label.length <= 8) return [label];

  let bestSplit = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const line1 = words.slice(0, i).join(' ');
    const line2 = words.slice(i).join(' ');
    const diff = Math.abs(line1.length - line2.length);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestSplit = i;
    }
  }
  return [words.slice(0, bestSplit).join(' '), words.slice(bestSplit).join(' ')];
}

export function Wheel({ sectors, spinning, lastSpinIndex, onSpin, canSpin }: WheelProps) {
  const [landed, setLanded] = useState(false);
  const wasSpinning = useRef(false);

  useEffect(() => {
    if (spinning) wasSpinning.current = true;
  }, [spinning]);

  const handleTransitionEnd = (e: TransitionEvent<HTMLDivElement>) => {
    if (e.propertyName !== 'transform' || !wasSpinning.current) return;
    wasSpinning.current = false;
    setLanded(true);
    window.setTimeout(() => setLanded(false), 700);
  };

  const sliceAngle = 360 / sectors.length;
  const rotation = spinning && lastSpinIndex !== undefined
    ? 1440 + (sectors.length - lastSpinIndex) * sliceAngle - sliceAngle / 2
    : lastSpinIndex !== undefined
      ? (sectors.length - lastSpinIndex) * sliceAngle - sliceAngle / 2
      : 0;

  // Ring of decorative marquee bulbs, spaced evenly regardless of sector count
  const bulbCount = Math.max(18, sectors.length * 3);
  const bulbRadius = 92;

  return (
    <div className={`wheel-container ${landed ? 'landed' : ''}`}>
      <div className="wheel-stage" aria-hidden="true" />

      <svg className="wheel-pointer" viewBox="0 0 44 54" width="40" height="49">
        <defs>
          <linearGradient id="pointerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff6d8" />
            <stop offset="35%" stopColor="#f0c94a" />
            <stop offset="70%" stopColor="#c9a227" />
            <stop offset="100%" stopColor="#8a6a1a" />
          </linearGradient>
        </defs>
        <path
          d="M22 52 L4 13 Q4 2 22 2 Q40 2 40 13 Z"
          fill="url(#pointerGrad)"
          stroke="#fffdf5"
          strokeWidth="1.5"
        />
        <circle cx="22" cy="15" r="4.2" fill="#a32438" stroke="#fff8e6" strokeWidth="1" />
      </svg>

      <div
        className={`wheel ${spinning ? 'spinning' : ''}`}
        style={{ transform: `rotate(${rotation}deg)` }}
        onTransitionEnd={handleTransitionEnd}
      >
        <svg viewBox="0 0 200 200" className="wheel-svg">
          <defs>
            <linearGradient id="rimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff6d8" />
              <stop offset="20%" stopColor="#f0c94a" />
              <stop offset="55%" stopColor="#c9a227" />
              <stop offset="80%" stopColor="#8a6a1a" />
              <stop offset="100%" stopColor="#5c4413" />
            </linearGradient>
            <radialGradient id="hubGrad" cx="35%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#fff6d8" />
              <stop offset="45%" stopColor="#e8c547" />
              <stop offset="100%" stopColor="#8a6a1a" />
            </radialGradient>
            <radialGradient id="glossGrad" cx="30%" cy="20%" r="85%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.38" />
              <stop offset="45%" stopColor="#ffffff" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="bulbLitGrad" cx="35%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#fff8d6" />
              <stop offset="55%" stopColor="#ffd85c" />
              <stop offset="100%" stopColor="#c9871a" />
            </radialGradient>
            <filter id="bulbGlow" x="-150%" y="-150%" width="400%" height="400%">
              <feGaussianBlur stdDeviation="1.3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* metallic outer rim */}
          <circle cx="100" cy="100" r="98" fill="url(#rimGrad)" />
          <circle cx="100" cy="100" r="93.5" fill="#0a1f44" />

          {/* sector wedges */}
          {sectors.map((sector, i) => {
            const startAngle = i * sliceAngle - 90;
            const endAngle = startAngle + sliceAngle;
            const startRad = (startAngle * Math.PI) / 180;
            const endRad = (endAngle * Math.PI) / 180;
            const wedgeR = 90;
            const x1 = 100 + wedgeR * Math.cos(startRad);
            const y1 = 100 + wedgeR * Math.sin(startRad);
            const x2 = 100 + wedgeR * Math.cos(endRad);
            const y2 = 100 + wedgeR * Math.sin(endRad);
            const largeArc = sliceAngle > 180 ? 1 : 0;
            const midAngle = startAngle + sliceAngle / 2;
            const midRad = (midAngle * Math.PI) / 180;
            const textRadius = 60;
            const textX = 100 + textRadius * Math.cos(midRad);
            const textY = 100 + textRadius * Math.sin(midRad);

            // Fit the full label within this wedge's arc width at textRadius,
            // wrapping to 2 lines and shrinking the font as needed.
            const lines = wrapLabel(sector.label);
            const chordWidth = 2 * textRadius * Math.sin((sliceAngle * Math.PI) / 180 / 2);
            const availableWidth = chordWidth * 0.82;
            const longestLine = Math.max(...lines.map((l) => l.length));
            const fontSize = Math.min(8.5, Math.max(4.5, availableWidth / (longestLine * 0.6)));
            const lineHeight = fontSize * 1.05;

            return (
              <g key={i}>
                <path
                  d={`M 100 100 L ${x1} ${y1} A ${wedgeR} ${wedgeR} 0 ${largeArc} 1 ${x2} ${y2} Z`}
                  fill={sectorColor(sector.kind, sector.categoryIndex)}
                  stroke="#0a1f44"
                  strokeWidth="1.25"
                />
                <text
                  className="wheel-label"
                  x={textX}
                  y={textY}
                  fill="#fff"
                  fontSize={fontSize}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${midAngle + 90}, ${textX}, ${textY})`}
                >
                  {lines.map((line, li) => (
                    <tspan
                      key={li}
                      x={textX}
                      dy={li === 0 ? -((lines.length - 1) * lineHeight) / 2 : lineHeight}
                    >
                      {line.toUpperCase()}
                    </tspan>
                  ))}
                </text>
              </g>
            );
          })}

          {/* glass gloss overlay */}
          <circle cx="100" cy="100" r="90" fill="url(#glossGrad)" style={{ mixBlendMode: 'overlay', pointerEvents: 'none' }} />

          {/* marquee bulbs set into the rim */}
          {Array.from({ length: bulbCount }).map((_, i) => {
            const angle = (360 / bulbCount) * i - 90;
            const rad = (angle * Math.PI) / 180;
            const cx = 100 + bulbRadius * Math.cos(rad);
            const cy = 100 + bulbRadius * Math.sin(rad);
            const lit = i % 2 === 0;
            return (
              <circle
                key={i}
                className={`bulb ${lit ? 'lit' : ''}`}
                cx={cx}
                cy={cy}
                r="2.4"
                fill={lit ? 'url(#bulbLitGrad)' : '#4a3d1f'}
                stroke="#2c2410"
                strokeWidth="0.4"
                filter={lit ? 'url(#bulbGlow)' : undefined}
                style={lit ? { animationDelay: `${(i % 7) * 0.3}s` } : undefined}
              />
            );
          })}

          {/* hub */}
          <circle cx="100" cy="100" r="16.5" fill="url(#rimGrad)" />
          <circle cx="100" cy="100" r="12.5" fill="url(#hubGrad)" stroke="#5c4413" strokeWidth="1" />
        </svg>
      </div>

      <button className="spin-button" onClick={onSpin} disabled={!canSpin || spinning}>
        {spinning ? 'Spinning…' : canSpin ? 'Spin' : 'No spins left'}
      </button>
    </div>
  );
}