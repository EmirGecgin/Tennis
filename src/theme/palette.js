/**
 * Renk token'larının tek kaynağı. Hex yalnızca burada yazılır.
 * Hem tailwind.config.js (CSS değişkenleri) hem uygulama kodu (SVG, ikon) buradan okur.
 *
 * @typedef {typeof light} Palette
 */
const light = {
  primary: '#0F3D2E',
  onPrimary: '#F7F8F5',
  accent: '#D7F33A',
  onAccent: '#111814',
  clay: '#D9653B',
  onClay: '#111814',
  background: '#F7F8F5',
  surface: '#FFFFFF',
  surfaceMuted: '#ECEFE8',
  line: '#DCE2D9',
  text: '#111814',
  textMuted: '#6B756F',
  success: '#1F9D55',
  danger: '#D64545',
  onDanger: '#FFFFFF',
  // Kort zemini panelleri ve skor tabelası: iki modda da koyu.
  court: '#0F3D2E',
  onCourt: '#F4F7F1',
  courtHard: '#2E6F8E',
  courtClay: '#D9653B',
  courtGrass: '#3F7D3A',
  courtCarpet: '#6B6F73',
};

/** @type {Palette} */
const dark = {
  primary: '#43A57E',
  onPrimary: '#06110C',
  accent: '#D7F33A',
  onAccent: '#111814',
  clay: '#E57A52',
  onClay: '#111814',
  background: '#0B120F',
  surface: '#141D19',
  surfaceMuted: '#1D2823',
  line: '#2A3731',
  text: '#EEF2EC',
  textMuted: '#95A29B',
  success: '#3DBB73',
  danger: '#EC6D6D',
  onDanger: '#190606',
  court: '#123A2C',
  onCourt: '#F4F7F1',
  courtHard: '#529ABB',
  courtClay: '#E57A52',
  courtGrass: '#63A55C',
  courtCarpet: '#92979C',
};

module.exports = { light, dark };
