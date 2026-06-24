export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const colors = {
  // Accent — keep our light blue in place of Airbnb coral
  primary: '#4A9EFF',
  primaryLight: '#7BB8FF',
  primaryDark: '#2B7FE0',
  primaryMuted: 'rgba(74, 158, 255, 0.12)',

  // Airbnb neutrals
  white: '#FFFFFF',
  offWhite: '#F7F7F7',
  grey50: '#F7F7F7',
  grey100: '#EBEBEB',
  grey200: '#DDDDDD',
  grey300: '#B0B0B0',
  grey400: '#717171',
  grey500: '#6A6A6A',
  grey600: '#484848',
  grey700: '#222222',
  grey800: '#000000',

  success: '#008A05',
  successLight: 'rgba(0, 138, 5, 0.10)',
  warning: '#E07912',
  warningLight: 'rgba(224, 121, 18, 0.12)',
  error: '#C13515',
  errorLight: 'rgba(193, 53, 21, 0.10)',
  info: '#4A9EFF',
  infoLight: 'rgba(74, 158, 255, 0.10)',

  fill: '#F7F7F7',
  separator: '#EBEBEB',
  border: '#DDDDDD',

  // Kept for backwards-compat with older component names
  glass: {
    background: '#FFFFFF',
    backgroundDark: '#F7F7F7',
    border: '#EBEBEB',
    borderLight: '#DDDDDD',
    shadow: 'rgba(0, 0, 0, 0.08)',
  },

  gradient: {
    start: '#FFFFFF',
    middle: '#FFFFFF',
    end: '#F7F7F7',
  },

  text: {
    primary: '#222222',
    secondary: '#717171',
    tertiary: '#B0B0B0',
    inverse: '#FFFFFF',
    accent: '#4A9EFF',
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
} as const;

export const typography = {
  largeTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.8,
  },
  h1: {
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.5,
  },
  h2: {
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  h3: {
    fontFamily: fonts.semiBold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  h4: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    lineHeight: 22,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 22,
  },
  bodySmall: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  footnote: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  caption: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 16,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  button: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    lineHeight: 22,
  },
  eyebrow: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
} as const;

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 6,
  },
  search: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 4,
  },
} as const;
