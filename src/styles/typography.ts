// Tipografía portada del proyecto web.
// El diseño web usa Work Sans (titulares) e Inter (cuerpo/labels). Aún no se
// enlazan los .ttf en RN, así que por ahora se usa la fuente del sistema y se
// reproduce el peso. Enlazar las fuentes reales es una tarea posterior.

export const FONT_SIZE = {
  tiny: 10, // text-[10px] (labels, footer)
  xSmall: 12, // text-xs
  small: 14, // text-sm (inputs, botón)
  regular: 16, // text-base (título de la card)
  large: 20,
  xLarge: 24, // text-2xl (WIO DRIVER)
};

export const FONT_WEIGHT = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
  black: '900',
} as const;

// Familias enlazadas (assets/fonts). En RN cada peso es una familia propia:
// se usa fontFamily (no fontWeight) para evitar bold sintético.
// Work Sans → titulares/botones/inputs. Inter → cuerpo/labels.
export const FONT_FAMILY = {
  workSansMedium: 'WorkSans-Medium',
  workSansBold: 'WorkSans-Bold',
  workSansExtraBold: 'WorkSans-ExtraBold',
  workSansBlack: 'WorkSans-Black',
  interRegular: 'Inter-Regular',
  interMedium: 'Inter-Medium',
  interSemiBold: 'Inter-SemiBold',
  interBold: 'Inter-Bold',
} as const;

export type FontSizeType = typeof FONT_SIZE;
export type FontWeightType = typeof FONT_WEIGHT;
export type FontFamilyType = typeof FONT_FAMILY;

export type FontSizeVariantsType = keyof FontSizeType;
export type FontWeightVariantsType = keyof FontWeightType;
