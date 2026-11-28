/**
 * MICER Color Palette
 * Inspired by studio hardware interfaces and minimalist consumer audio gear.
 */
export const Colors = {
  // Surfaces
  background: '#0A0C0F',
  surface: '#111419',
  surfaceElevated: '#171B22',
  surfacePressed: '#1E232D',

  // Hairlines & dividers
  border: '#1F242E',
  borderSubtle: '#161A22',
  borderActive: '#3B82F6',

  // Typography
  textPrimary: '#F3F5F8',
  textSecondary: '#949CA8',
  textMuted: '#5C6472',

  // Accents
  accent: '#4F8BFF',
  accentDim: 'rgba(79, 139, 255, 0.14)',
  accentGlow: 'rgba(79, 139, 255, 0.32)',
  violetAccent: '#7C6BFF',

  // Semantic / Hardware states
  live: '#FF453A',
  liveDim: 'rgba(255, 69, 58, 0.14)',
  connected: '#30D158',
  connectedDim: 'rgba(48, 209, 88, 0.14)',
  warning: '#FF9F0A',
  warningDim: 'rgba(255, 159, 10, 0.14)',
  error: '#FF453A',
  errorDim: 'rgba(255, 69, 58, 0.14)',

  // Meter levels
  meterLow: '#4F8BFF',
  meterMid: '#30D158',
  meterPeak: '#FF9F0A',
  meterClip: '#FF453A',
} as const;

export type ColorToken = keyof typeof Colors;

