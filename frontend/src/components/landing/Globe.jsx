const HUB = { x: 300, y: 240 }
const NODES = [
  { x: 170, y: 165 }, { x: 200, y: 335 }, { x: 385, y: 150 },
  { x: 405, y: 315 }, { x: 300, y: 385 }, { x: 140, y: 255 },
]
const arc = (n) =>
  `M${HUB.x} ${HUB.y} Q${(HUB.x + n.x) / 2} ${(HUB.y + n.y) / 2 - 45} ${n.x} ${n.y}`

export default function Globe({ label }) {
  return (
    <svg className="globe" viewBox="0 0 500 500" role="img" aria-label={label}>
      <defs>
        <radialGradient id="gl-body" cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#2A8A62" />
          <stop offset="0.55" stopColor="#15543B" />
          <stop offset="1" stopColor="#082A1D" />
        </radialGradient>
        <radialGradient id="gl-shade" cx="50%" cy="50%" r="50%">
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </radialGradient>
        <radialGradient id="gl-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0.8" stopColor="#9BD66D" stopOpacity="0.25" />
          <stop offset="1" stopColor="#9BD66D" stopOpacity="0" />
        </radialGradient>
        <pattern id="gl-dots" width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="5" cy="5" r="1.5" fill="#9BD66D" />
        </pattern>
        <clipPath id="gl-clip"><circle cx="250" cy="250" r="200" /></clipPath>
      </defs>

      <circle cx="250" cy="250" r="240" fill="url(#gl-halo)" />
      <circle cx="250" cy="250" r="200" fill="url(#gl-body)" />

      <g clipPath="url(#gl-clip)">
        <rect x="50" y="50" width="400" height="400" fill="url(#gl-dots)" opacity="0.3" />
        <g fill="none" stroke="#9BD66D" strokeOpacity="0.22">
          <ellipse cx="250" cy="250" rx="70" ry="200" />
          <ellipse cx="250" cy="250" rx="140" ry="200" />
          {[120, 185, 250, 315, 380].map((y) => (
            <line key={y} x1="50" x2="450" y1={y} y2={y} />
          ))}
        </g>
        <circle cx="250" cy="250" r="200" fill="url(#gl-shade)" />
      </g>
      <circle cx="250" cy="250" r="200" fill="none" stroke="#9BD66D" strokeOpacity="0.35" />

      <ellipse cx="250" cy="250" rx="235" ry="80" fill="none" stroke="#F5A623" strokeOpacity="0.3"
        strokeDasharray="3 7" transform="rotate(-22 250 250)" />

      {NODES.map((n, i) => <path key={`a${i}`} d={arc(n)} className="globe__arc" style={{ animationDelay: `${-i * 0.5}s` }} />)}
      {NODES.map((n, i) => (
        <g key={`n${i}`}>
          <circle cx={n.x} cy={n.y} r="9" fill="none" stroke="#fff" strokeOpacity="0.35" />
          <circle cx={n.x} cy={n.y} r="4.5" fill="#fff" />
        </g>
      ))}

      <circle cx={HUB.x} cy={HUB.y} r="10" fill="#F5A623" className="globe__pulse" />
      <circle cx={HUB.x} cy={HUB.y} r="10" fill="#F5A623" />
    </svg>
  )
}