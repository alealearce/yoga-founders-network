/**
 * Fonts for the social cards (app/api/social/image). Fetched once from
 * jsDelivr/fontsource and cached in module scope.
 *
 * The brand fonts carry the basic Latin set only. Any other character (a ₹ in
 * a workshop price, a € or ł in a name) made Satori ask Google Fonts for a
 * "dynamic font", which answered 400, so the character was dropped from the
 * card that went out (Dec 5 2026: three slides of the Saturday workshop post).
 * Noto Sans Latin Extended is loaded last as a fallback: Satori tries every
 * loaded font before it asks for a dynamic one. It covers accented letters
 * and the currency signs U+20A0-20C0. Noto Sans Symbols and Symbols 2 follow
 * it for shapes, arrows and stars (Dec 6 2026: a ◆ in the Sunday post was dropped
 * the same way). tests/card-fonts.test.ts checks this.
 */

export const FONT_FILES = {
  serif:     'https://cdn.jsdelivr.net/npm/@fontsource/noto-serif@5.0.18/files/noto-serif-latin-500-normal.woff',
  serifBold: 'https://cdn.jsdelivr.net/npm/@fontsource/noto-serif@5.0.18/files/noto-serif-latin-700-normal.woff',
  sans:      'https://cdn.jsdelivr.net/npm/@fontsource/manrope@5.0.18/files/manrope-latin-500-normal.woff',
  sansBold:  'https://cdn.jsdelivr.net/npm/@fontsource/manrope@5.0.18/files/manrope-latin-700-normal.woff',
  sansBlack: 'https://cdn.jsdelivr.net/npm/@fontsource/manrope@5.0.18/files/manrope-latin-800-normal.woff',
  extra:     'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans@5.0.18/files/noto-sans-latin-ext-500-normal.woff',
  extraBold: 'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans@5.0.18/files/noto-sans-latin-ext-700-normal.woff',
  symbols:   'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-symbols@5.3.1/files/noto-sans-symbols-symbols-400-normal.woff',
  symbols2:  'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-symbols-2@5.3.1/files/noto-sans-symbols-2-symbols-400-normal.woff',
} as const;

export type CardFont = { name: string; data: ArrayBuffer; weight: 400 | 500 | 700 | 800; style: 'normal' };

let fontCache: CardFont[] | null = null;

export async function loadCardFonts(): Promise<CardFont[]> {
  if (fontCache) return fontCache;
  const [serif, serifBold, sans, sansBold, sansBlack, extra, extraBold, symbols, symbols2] = await Promise.all(
    Object.values(FONT_FILES).map((u) => fetch(u).then((r) => {
      if (!r.ok) throw new Error(`card font ${u} returned ${r.status}`);
      return r.arrayBuffer();
    }))
  );
  fontCache = [
    { name: 'Noto Serif', data: serif, weight: 500, style: 'normal' },
    { name: 'Noto Serif', data: serifBold, weight: 700, style: 'normal' },
    { name: 'Manrope', data: sans, weight: 500, style: 'normal' },
    { name: 'Manrope', data: sansBold, weight: 700, style: 'normal' },
    { name: 'Manrope', data: sansBlack, weight: 800, style: 'normal' },
    // Fallback for characters outside basic Latin. Keep last.
    { name: 'Noto Sans', data: extra, weight: 500, style: 'normal' },
    { name: 'Noto Sans', data: extraBold, weight: 700, style: 'normal' },
    { name: 'Noto Sans Symbols', data: symbols, weight: 400, style: 'normal' },
    { name: 'Noto Sans Symbols 2', data: symbols2, weight: 400, style: 'normal' },
  ];
  return fontCache;
}
