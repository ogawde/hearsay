const BULBS = ["#ff5a5f", "#f2c45a", "#6fd39a", "#7cc4ff"];

/** A string of twinkling lights. */
export function StringLights() {
  return (
    <div aria-hidden className="flex h-6 items-start justify-around overflow-hidden border-t-2 border-[#0a211b] bg-[#0f2e26]">
      {Array.from({ length: 36 }, (_, i) => (
        <span key={i} className="flex shrink-0 flex-col items-center px-2.5">
          <span className="h-1.5 w-1.5 bg-[#0a211b]" />
          <span
            className="twinkle h-3 w-2.5 rounded-full"
            style={{ background: BULBS[i % 4], boxShadow: `0 0 10px ${BULBS[i % 4]}`, animationDelay: `${(i % 5) * 0.45}s` }}
          />
        </span>
      ))}
    </div>
  );
}

/** Gentle falling snow for a relatively positioned parent. */
export function Snow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 28 }, (_, i) => {
        const size = 3 + (i % 4);
        return (
          <span
            key={i}
            className="snowflake absolute top-0 rounded-full bg-white/50"
            style={{
              left: `${(i * 37) % 100}%`,
              width: size,
              height: size,
              animationDuration: `${12 + (i % 7) * 2}s`,
              animationDelay: `-${(i * 1.7) % 14}s`,
            }}
          />
        );
      })}
    </div>
  );
}

/** Snowy hills and pines along the bottom of the hero. */
export function TreeLine() {
  const trees = [[40, 1], [95, 0.7], [150, 0.85], [380, 0.6], [420, 0.45], [800, 0.5], [840, 0.7], [1050, 0.8], [1105, 1.05], [1165, 0.75]];
  return (
    <svg aria-hidden viewBox="0 0 1200 110" preserveAspectRatio="xMidYMax slice" className="relative block h-20 w-full sm:h-28">
      {trees.map(([x, s]) => (
        <g key={x} transform={`translate(${x} 100) scale(${s})`}>
          <rect x="-4" y="-12" width="8" height="14" fill="#5b3a2e" />
          <path d="M0 -90 L22 -55 H12 L30 -30 H18 L36 -8 H-36 L-18 -30 H-30 L-12 -55 H-22Z" fill="#2f7a55" />
          <path d="M0 -90 L10 -74 L0 -78 L-10 -74Z" fill="#f6f8f5" />
        </g>
      ))}
      <path d="M0 92 Q200 70 420 90 T820 88 T1200 86 V110 H0Z" fill="#f6f8f5" />
    </svg>
  );
}
