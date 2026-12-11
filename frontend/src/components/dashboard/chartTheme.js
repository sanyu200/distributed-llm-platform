// Same palette as the CSS variables (Recharts needs real color values).
export const COLORS = {
  forest: '#092D20',
  olive: '#15543B',
  soft: '#3F9A63',
  brown: '#F5A623', // golden orange (name kept so existing charts need no edits)
  danger: '#b3402f',
  grid: 'rgba(9, 45, 32, 0.12)',
  tick: '#4F6358',
}

// Colours for the error-type donut.
export const ERROR_PALETTE = ['#F5A623', '#b3402f', '#15543B', '#3F9A63', '#9BD66D', '#9A5F00']

export const axisProps = {
  tick: { fill: COLORS.tick, fontSize: 12 },
  tickLine: false,
  axisLine: { stroke: COLORS.grid },
}