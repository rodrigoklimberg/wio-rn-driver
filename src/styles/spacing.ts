// Escala de espaciado derivada del uso real en el proyecto web (Tailwind).
export const SPACING = {
  xSmall: 4, // gap/padding mínimos
  small: 8, // gap-2
  smallMedium: 12, // space-y-3, p-3, gap-3
  medium: 16, // space-y-4
  mediumLarge: 20, // p-5 (card)
  large: 24, // p-6 (página)
  xLarge: 32,
};

// Radios de borde (rounded-lg = 8, rounded-xl = 12).
export const RADIUS = {
  small: 4,
  medium: 8, // rounded-lg
  large: 12, // rounded-xl
  full: 9999,
};

export type SpacingType = typeof SPACING;
export type RadiusType = typeof RADIUS;
