// Paleta WIO portada de los tokens --wio-* y valores usados en el proyecto web.
// Marca por defecto (WIO). El sistema multi-marca llegará en una etapa posterior.
export const COLORS = {
  // Superficies
  surface: '#f0eded', // --wio-surface (fondo de página)
  surfaceRaised: '#f6f3f2', // --wio-surface-raised (banner de estado)
  card: '#ffffff',
  white: '#ffffff',
  black: '#000000',

  // Marca
  primary: {
    main: '#003178', // --wio-primary
    dark: '#0d47a1', // --wio-primary-dark
    contrast: '#ffffff',
  },

  // Texto
  text: {
    primary: '#1b1c1c', // --wio-on-surface
    secondary: '#434652', // --wio-on-surface-alt
    muted: '#737783', // --wio-muted-fg
  },

  // UI
  inputBg: '#eae7e7', // --wio-border (fondo de inputs)
  disabled: '#c3c6d4', // --wio-disabled

  // Estados
  error: {
    main: '#93000a',
    light: '#ffdad6',
  },
  success: {
    icon: '#217128',
    text: '#1b6d24',
    light: '#a0f399',
  },
  warning: {
    bg: '#ffdcc2',
    text: '#2e1500',
  },

  // Semánticos
  logout: '#ba1a1a',
  statBg: '#f9f7f7',
  menuBorder: '#e5e2e1',

  // Translúcidos y sombra
  cardBorder: 'rgba(195,198,212,0.15)',
  divider: 'rgba(195,198,212,0.2)',
  shadow: 'rgba(0,49,120,0.08)',
};

// Devuelve un hex de 6 dígitos con alpha a partir de un porcentaje (0-100).
export const getRgba = (color: string, percentage: number) => {
  const alpha = Math.round(percentage >= 100 ? 255 : (percentage * 255) / 100);
  const alphaHex = alpha.toString(16);
  return `${color}${alphaHex.length < 2 ? `0${alphaHex}` : alphaHex.slice(0, 2)}`;
};

export type ColorsType = typeof COLORS;
export type ColorsVariantsType = keyof ColorsType;
