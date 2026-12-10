import { useMemo } from 'react'
import './ParticleBackground.css'

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export default function ParticleBackground({ count = 40, seed = 1 }) {
  const dots = useMemo(() => {
    const r = rng(seed)
    return Array.from({ length: count }, (_, id) => {
      const big = r() < 0.12
      const size = big ? 8 + r() * 5 : 2 + r() * 4
      return {
        id,
        gold: r() < 0.18,
        style: {
          '--x': `${(r() * 100).toFixed(2)}%`,
          '--y': `${(r() * 100).toFixed(2)}%`,
          '--s': `${size.toFixed(1)}px`,
          '--o': (big ? 0.25 + r() * 0.25 : 0.4 + r() * 0.5).toFixed(2),
          '--d': `${(14 + r() * 18).toFixed(1)}s`,
          '--delay': `${(-r() * 30).toFixed(1)}s`, // negative: already mid-motion on load
          '--dx': `${((r() - 0.5) * 70).toFixed(0)}px`,
          '--dy': `${(-30 - r() * 80).toFixed(0)}px`,
        },
      }
    })
  }, [count, seed])

  return (
    <div className="particles" aria-hidden="true">
      {dots.map((d) => (
        <span key={d.id} className={`particles__dot ${d.gold ? 'particles__dot--gold' : ''}`} style={d.style} />
      ))}
    </div>
  )
}