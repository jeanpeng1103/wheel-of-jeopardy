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

export function Wheel({ sectors, spinning, lastSpinIndex, onSpin, canSpin }: WheelProps) {
  const sliceAngle = 360 / sectors.length;
  const rotation = spinning && lastSpinIndex !== undefined
    ? 1440 + (sectors.length - lastSpinIndex) * sliceAngle - sliceAngle / 2
    : lastSpinIndex !== undefined
      ? (sectors.length - lastSpinIndex) * sliceAngle - sliceAngle / 2
      : 0;

  return (
    <div className="wheel-container">
      <div className="wheel-pointer">▼</div>
      <div
        className={`wheel ${spinning ? 'spinning' : ''}`}
        style={{ transform: `rotate(${rotation}deg)` }}
      >
        <svg viewBox="0 0 200 200" className="wheel-svg">
          {sectors.map((sector, i) => {
            const startAngle = i * sliceAngle - 90;
            const endAngle = startAngle + sliceAngle;
            const startRad = (startAngle * Math.PI) / 180;
            const endRad = (endAngle * Math.PI) / 180;
            const x1 = 100 + 95 * Math.cos(startRad);
            const y1 = 100 + 95 * Math.sin(startRad);
            const x2 = 100 + 95 * Math.cos(endRad);
            const y2 = 100 + 95 * Math.sin(endRad);
            const largeArc = sliceAngle > 180 ? 1 : 0;
            const midAngle = startAngle + sliceAngle / 2;
            const midRad = (midAngle * Math.PI) / 180;
            const textX = 100 + 62 * Math.cos(midRad);
            const textY = 100 + 62 * Math.sin(midRad);
            const label = sector.label.length > 12 ? sector.label.slice(0, 10) + '…' : sector.label;

            return (
              <g key={i}>
                <path
                  d={`M 100 100 L ${x1} ${y1} A 95 95 0 ${largeArc} 1 ${x2} ${y2} Z`}
                  fill={sectorColor(sector.kind)}
                  stroke="#fff"
                  strokeWidth="1"
                />
                <text
                  x={textX}
                  y={textY}
                  fill="#fff"
                  fontSize="7"
                  fontWeight="bold"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${midAngle + 90}, ${textX}, ${textY})`}
                >
                  {label}
                </text>
              </g>
            );
          })}
          <circle cx="100" cy="100" r="12" fill="#c9a227" stroke="#fff" strokeWidth="2" />
        </svg>
      </div>
      <button className="spin-button" onClick={onSpin} disabled={!canSpin || spinning}>
        {spinning ? 'Spinning…' : 'SPIN'}
      </button>
    </div>
  );
}
