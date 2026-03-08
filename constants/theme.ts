// Light-Cartesian Theme
export const Colors = {
  // Core Cartesian palette
  primary: '#0066FF',
  primaryLight: '#E5F0FF',
  primaryDark: '#0044BB',
  accent: '#00D4AA',
  accentLight: '#E0FBF5',
  accentDark: '#009D7E',

  // Grid / background
  background: '#F0F0F0',
  gridLine: '#D4D4D4',
  gridLineStrong: '#B8B8B8',
  surface: '#FFFFFF',

  // Status
  success: '#00C07A',
  successLight: '#E0F9EE',
  error: '#FF3B52',
  errorLight: '#FFEEF0',
  warning: '#FFB820',
  warningLight: '#FFF6E0',

  // Text
  heading: '#111111',
  body: '#555555',
  muted: '#999999',
  coordinate: '#AAAAAA',
  placeholder: '#BBBBBB',

  // UI
  card: '#FFFFFF',
  border: '#E0E0E0',
  divider: '#EBEBEB',
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(0,0,0,0.5)',
  tabBar: '#FFFFFF',
  secondaryText: '#999999',
  inputBg: '#F8F8F8',

  // Cartesian special
  radarRing: 'rgba(0, 204, 170, 0.15)',
  radarLine: '#00D4AA',
  matchLine: '#00D4AA',
  matchGlow: 'rgba(0, 212, 170, 0.4)',
  coordText: '#AAAAAA',
};

export const Shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  elevated: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 6,
  },
  button: {
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5,
  },
  glow: {
    shadowColor: '#00D4AA',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 8,
  },
};

export const BorderRadius = {
  xs: 4,
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  xxl: 24,
  full: 9999,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const FontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  xxxl: 28,
  hero: 34,
};

// Monospaced font for coordinates and data
export const MonoFont = 'Courier New';
