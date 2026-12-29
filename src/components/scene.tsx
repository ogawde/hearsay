function Present({ x, y, w, h, color, ribbon }: { x: number; y: number; w: number; h: number; color: string; ribbon: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx="3" fill={color} />
      <rect x={w / 2 - 5} width="10" height={h} fill={ribbon} />
      <rect y={h / 2 - 4} width={w} height="8" fill={ribbon} />
      <path d={`M${w / 2} 0 q-16 -16 -14 -2Z M${w / 2} 0 q16 -16 14 -2Z`} fill={ribbon} stroke={ribbon} strokeWidth="3" />
    </g>
  );
}

/** The memory game picture. Facts here must match SCENE_FACTS. */
export function Scene() {
  const flakes = Array.from({ length: 24 }, (_, i) => ({
    x: 66 + (i % 6) * 29 + ((i * 7) % 11),
    y: 68 + Math.floor(i / 6) * 28 + ((i * 13) % 14),
    r: 2.5 + (i % 3),
  }));
  return (
    <svg
      viewBox="0 0 800 480"
      role="img"
      aria-label="A living room at Christmas. An orange cat carries off cookies. Three presents sit under the tree. A clock shows three o'clock and it is snowing outside. One person wears a yellow scarf and another in a blue sweater wears a red Santa hat."
      className="w-full rounded-xl border shadow-sm"
    >
      <rect width="800" height="480" fill="#f3e3c8" />
      <rect y="320" width="800" height="160" fill="#a9744f" />
      <path d="M0 360 H800 M0 405 H800 M0 450 H800" stroke="#94623f" strokeWidth="2" />
      <ellipse cx="420" cy="420" rx="230" ry="42" fill="#e9d7b8" />

      {/* snowy window */}
      <rect x="50" y="50" width="180" height="150" fill="#2b4466" />
      <path d="M50 180 Q100 160 140 178 T230 172 V200 H50Z" fill="#fff" />
      <g fill="#fff">
        {flakes.map((f, i) => <circle key={i} cx={f.x} cy={f.y} r={f.r} />)}
      </g>
      <g fill="none" stroke="#7a4e33" strokeWidth="10">
        <rect x="50" y="50" width="180" height="150" />
        <path d="M140 50 V200 M50 125 H230" strokeWidth="6" />
      </g>

      {/* clock */}
      <circle cx="320" cy="100" r="46" fill="#fff" stroke="#7a4e33" strokeWidth="7" />
      <g fontSize="15" fontWeight="700" textAnchor="middle" fill="#2a1d14">
        <text x="320" y="73">12</text>
        <text x="354" y="105">3</text>
        <text x="320" y="138">6</text>
        <text x="286" y="105">9</text>
      </g>
      <path d="M320 100 V79" stroke="#2a1d14" strokeWidth="4" strokeLinecap="round" />
      <path d="M320 100 H342" stroke="#2a1d14" strokeWidth="6" strokeLinecap="round" />

      {/* tree */}
      <rect x="668" y="290" width="24" height="40" fill="#6b4a33" />
      <path d="M680 60 L735 150 H712 L755 220 H728 L775 300 H585 L632 220 H605 L648 150 H625Z" fill="#2c7a4b" />
      <polygon points="680,38 686,54 703,54 689,64 694,80 680,70 666,80 671,64 657,54 674,54" fill="#f2b632" />
      <g fill="#fff3c4">
        {[[670, 120], [700, 140], [655, 185], [690, 200], [720, 210], [640, 265], [680, 250], [725, 275]].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="5" />
        ))}
      </g>
      <Present x={580} y={318} w={58} h={50} color="#c8283a" ribbon="#fff" />
      <Present x={650} y={300} w={62} h={68} color="#7d4cc2" ribbon="#f2c45a" />
      <Present x={724} y={326} w={56} h={42} color="#1f9e8f" ribbon="#fff" />

      {/* side table with empty plate */}
      <rect x="395" y="270" width="110" height="12" rx="4" fill="#7a4e33" />
      <rect x="405" y="282" width="9" height="65" fill="#7a4e33" />
      <rect x="486" y="282" width="9" height="65" fill="#7a4e33" />
      <ellipse cx="450" cy="267" rx="36" ry="7" fill="#fff" stroke="#c9bba5" strokeWidth="2" />
      <g fill="#b07a3c"><circle cx="440" cy="266" r="2" /><circle cx="455" cy="268" r="2.5" /><circle cx="462" cy="265" r="1.8" /></g>

      {/* person in yellow scarf */}
      <g>
        <rect x="102" y="320" width="13" height="60" fill="#3a3a3a" />
        <rect x="125" y="320" width="13" height="60" fill="#3a3a3a" />
        <rect x="93" y="250" width="54" height="85" rx="16" fill="#8a8f98" />
        <circle cx="120" cy="228" r="22" fill="#e8b48f" />
        <path d="M97 226 Q120 192 143 226 Q120 212 97 226Z" fill="#3b2a20" />
        <rect x="96" y="246" width="48" height="16" rx="8" fill="#ffd21f" stroke="#c99a00" strokeWidth="2" />
        <path d="M122 258 h16 v52 h-16Z" fill="#ffd21f" stroke="#c99a00" strokeWidth="2" />
        <path d="M125 310 v8 M130 310 v8 M135 310 v8" stroke="#c99a00" strokeWidth="3" />
      </g>

      {/* person in blue sweater and Santa hat */}
      <g>
        <rect x="262" y="330" width="13" height="50" fill="#3a3a3a" />
        <rect x="286" y="330" width="13" height="50" fill="#3a3a3a" />
        <rect x="253" y="250" width="54" height="90" rx="14" fill="#2457c5" />
        <path d="M302 270 L340 290" stroke="#2457c5" strokeWidth="13" strokeLinecap="round" />
        <circle cx="280" cy="228" r="22" fill="#b97a56" />
        <path d="M256 218 Q262 175 305 182 Q330 188 330 212 Q312 198 304 218Z" fill="#d62828" />
        <rect x="252" y="211" width="56" height="12" rx="6" fill="#fff" stroke="#ddd" />
        <circle cx="330" cy="214" r="9" fill="#fff" stroke="#ddd" />
      </g>

      {/* cat with cookies */}
      <g transform="translate(380 365)">
        <path d="M-60 30 h30 M-70 50 h35" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        <path d="M10 40 Q-30 30 -20 -5" fill="none" stroke="#e8791c" strokeWidth="11" strokeLinecap="round" />
        <ellipse cx="55" cy="45" rx="50" ry="24" fill="#ef8424" />
        <path d="M35 24 v16 M55 22 v18 M75 25 v15" stroke="#b8560c" strokeWidth="6" />
        <g stroke="#ef8424" strokeWidth="11" strokeLinecap="round">
          <path d="M25 60 L12 85 M45 62 L45 88 M75 62 L85 88 M90 58 L108 80" />
        </g>
        <circle cx="108" cy="28" r="24" fill="#ef8424" />
        <polygon points="88,16 90,-8 106,6" fill="#ef8424" />
        <polygon points="112,6 126,-8 128,18" fill="#ef8424" />
        <circle cx="104" cy="25" r="3.5" fill="#222" />
        <circle cx="120" cy="25" r="3.5" fill="#222" />
        {[[138, 42], [164, 50]].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <circle r="16" fill="#d9a05b" stroke="#8f5a22" strokeWidth="2.5" />
            <g fill="#4a2c1a"><circle cx="-6" cy="-5" r="3" /><circle cx="6" cy="-3" r="3" /><circle cx="0" cy="7" r="3" /></g>
          </g>
        ))}
      </g>
    </svg>
  );
}
