// Same palette as the CSS variables (Recharts needs real color values).
export const COLORS = {
  forest: '#354B35',
  olive: '#607747',
  soft: '#6F8A53',
  brown: '#765438',
  danger: '#b3402f',
  grid: 'rgba(53, 75, 53, 0.12)',
  tick: '#5b6b5b',
}

// Earthy colors for the error-type donut.
export const ERROR_PALETTE = ['#765438', '#b3402f', '#a88a5e', '#6F8A53', '#354B35', '#c9b79c']

export const axisProps = {
  tick: { fill: COLORS.tick, fontSize: 12 },
  tickLine: false,
  axisLine: { stroke: COLORS.grid },
}