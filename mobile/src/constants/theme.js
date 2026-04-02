import appConfig from '../config/appConfig'

export const Colors = {
  primary: {
    50: '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#3b82f6',
    600: '#2563eb',
    700: '#1d4ed8',
    800: '#1e40af',
    900: '#1e3a8a',
  },
  success: {
    50: '#f0fdf4',
    100: '#dcfce7',
    200: '#bbf7d0',
    300: '#86efac',
    400: '#4ade80',
    500: '#22c55e',
    600: '#16a34a',
    700: '#15803d',
    800: '#166534',
    900: '#14532d',
  },
  danger: {
    50: '#fef2f2',
    100: '#fee2e2',
    200: '#fecaca',
    300: '#fca5a5',
    400: '#f87171',
    500: '#ef4444',
    600: '#dc2626',
    700: '#b91c1c',
    800: '#991b1b',
    900: '#7f1d1d',
  },
  warning: {
    50: '#fffbeb',
    100: '#fef3c7',
    200: '#fde68a',
    300: '#fcd34d',
    400: '#fbbf24',
    500: '#f59e0b',
    600: '#d97706',
    700: '#b45309',
    800: '#92400e',
    900: '#78350f',
  },
  gray: {
    50: '#f9fafb',
    100: '#f3f4f6',
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#6b7280',
    600: '#4b5563',
    700: '#374151',
    800: '#1f2937',
    900: '#111827',
  },
  white: '#ffffff',
  black: '#000000'
}

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
  '3xl': 64,
}

export const Typography = {
  sizes: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
    '5xl': 48,
  },
  weights: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
  },
  lineHeights: {
    none: 1,
    tight: 1.25,
    snug: 1.375,
    normal: 1.5,
    relaxed: 1.625,
    loose: 2,
  }
}

export const BorderRadius = {
  none: 0,
  sm: 2,
  base: 4,
  md: 6,
  lg: 8,
  xl: 12,
  '2xl': 16,
  '3xl': 24,
  full: 999,
}

export const Shadows = {
  sm: {
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  base: {
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  md: {
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 6,
  },
  lg: {
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 15,
  },
  xl: {
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.1,
    shadowRadius: 25,
    elevation: 25,
  },
}

// Constantes de la aplicación
export const Constants = {
  API_URL: appConfig.apiUrl,
  TOKEN_KEY: appConfig.tokenKey,
  LEAGUE_NAME: appConfig.leagueName,
  CURRENT_SEASON: appConfig.currentSeason,
  BUDGET_LIMIT: 110, // 110 millones
  MAX_PLAYERS_PER_TEAM: 3,
  TOTAL_PLAYERS: 11,
}

// Constantes de posiciones
export const PlayerPositions = {
  GOALKEEPER: {
    key: 'GOALKEEPER',
    name: 'Portero',
    shortName: 'POR',
    color: Colors.warning[500],
    backgroundColor: Colors.warning[50],
    min: 1,
    max: 1,
  },
  DEFENDER: {
    key: 'DEFENDER',
    name: 'Defensor',
    shortName: 'DEF',
    color: Colors.primary[500],
    backgroundColor: Colors.primary[50],
    min: 3,
    max: 5,
  },
  MIDFIELDER: {
    key: 'MIDFIELDER',
    name: 'Mediocampista',
    shortName: 'MED',
    color: Colors.success[500],
    backgroundColor: Colors.success[50],
    min: 3,
    max: 5,
  },
  FORWARD: {
    key: 'FORWARD',
    name: 'Delantero',
    shortName: 'DEL',
    color: Colors.danger[500],
    backgroundColor: Colors.danger[50],
    min: 1,
    max: 3,
  },
}

// Configuración de notificaciones
export const NotificationTypes = {
  GOAL: 'goal',
  CARD: 'card',
  SUBSTITUTION: 'substitution',
  MATCH_START: 'match_start',
  MATCH_END: 'match_end',
  TRANSFER_WINDOW: 'transfer_window',
}

export default {
  Colors,
  Spacing,
  Typography,
  BorderRadius,
  Shadows,
  Constants,
  PlayerPositions,
  NotificationTypes,
}