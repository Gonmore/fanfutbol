import { Colors as DefaultColors } from '../constants/theme';

// Estado global del tema (se puede manejar con Zustand o Context si es necesario)
let currentTheme = {
  primaryColor: '#3b82f6',
  secondaryColor: '#1e40af',
  appName: 'FanFutBol',
  logoUrl: ''
};

export const updateTheme = (newTheme) => {
  currentTheme = { ...currentTheme, ...newTheme };
};

export const getCurrentTheme = () => currentTheme;

// Función para generar paleta de colores desde color primario
export const generateColorPalette = (baseColor) => {
  // Esta función puede expandirse para generar automáticamente
  // diferentes tonos basados en el color base
  return {
    50: lighten(baseColor, 0.4),
    100: lighten(baseColor, 0.3),
    200: lighten(baseColor, 0.2),
    300: lighten(baseColor, 0.1),
    400: lighten(baseColor, 0.05),
    500: baseColor,
    600: darken(baseColor, 0.05),
    700: darken(baseColor, 0.1),
    800: darken(baseColor, 0.2),
    900: darken(baseColor, 0.3),
  };
};

// Funciones auxiliares para manipular colores
function lighten(color, factor) {
  // Convierte hex a RGB, aplica lightening, y regresa a hex
  const hex = color.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  
  const newR = Math.round(r + (255 - r) * factor);
  const newG = Math.round(g + (255 - g) * factor);
  const newB = Math.round(b + (255 - b) * factor);
  
  return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
}

function darken(color, factor) {
  // Convierte hex a RGB, aplica darkening, y regresa a hex
  const hex = color.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  
  const newR = Math.round(r * (1 - factor));
  const newG = Math.round(g * (1 - factor));
  const newB = Math.round(b * (1 - factor));
  
  return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
}

// Colores dinámicos que se actualizan según el tema
export const getThemeColors = () => {
  const theme = getCurrentTheme();
  
  return {
    ...DefaultColors,
    // Sobrescribe los colores primarios con los del tema actual
    primary: generateColorPalette(theme.primaryColor),
    blue: generateColorPalette(theme.primaryColor),
    secondary: generateColorPalette(theme.secondaryColor),
    
    // Colores específicos para posiciones de jugadores
    yellow: DefaultColors.warning || {
      100: '#fef3c7',
      300: '#fcd34d',
      800: '#92400e'
    },
    green: DefaultColors.success || {
      100: '#dcfce7',
      300: '#86efac',
      600: '#16a34a',
      800: '#166534'
    },
    red: DefaultColors.danger || {
      100: '#fee2e2',
      300: '#fca5a5',
      600: '#dc2626',
      800: '#991b1b'
    }
  };
};

// Hook personalizado para usar colores del tema (para uso futuro con Context)
export const useThemeColors = () => {
  return getThemeColors();
};

export default {
  updateTheme,
  getCurrentTheme,
  getThemeColors,
  useThemeColors,
  generateColorPalette
};