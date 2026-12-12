/**
 * Unified Signature Master Theme (方案 A · 唯一终极主视觉):
 * Fuses deep royal astral indigo-violet atmosphere + Penacony molten gold & silver-cyan Halovian halos
 * + dual flowing silk light ribbons for maximum 16:9 classroom projector legibility and HoYoverse grandeur.
 */
export const MASTER_THEME = {
  id: 'astral-gold',
  name: '星穹鎏金圣夜',
  tagline: '星穹鎏金 · 每一道光环都映照一位同行者',
  three: {
    // Rich luminous royal midnight-indigo sky (high contrast on projectors, zero dead black!)
    bgTop: 0x071028,
    bgMid: 0x111f47,
    bgHorizon: 0x223368,
    fogColor: 0x0c1738,
    fogDensity: 0.014,
    backdropGlow: 0x3b52a8,

    // Penacony molten champagne gold + celestial ice-cyan Halovian halos
    haloPrimary: 0xffd26b,
    haloSecondary: 0x7ce4ff,
    haloAccent: 0xfff2c6,

    // Dual flowing silk ribbons: 1 liquid champagne gold + 1 astral aurora cyan
    ribbonA: 0xffd36e,
    ribbonB: 0x6ce5ff,

    // Sparkling stardust canopy veil
    mistLow: 0x225fa8,
    mistHigh: 0x8de4ff,
    mistTip: 0xffefc2,

    // Sweeping Aurora curtain behind the sculpture
    auroraA: 0x1e40af,
    auroraB: 0x38bdf8,
    auroraC: 0xc084fc,

    // 1024px engraved Astrolabe sanctuary floor & center crystal beam
    astrolabeColor: 0x99d6ff,
    astrolabeAccent: 0xf7cf74,
    coreBeamColor: 0x9be6ff,

    // Summit Star of Bethlehem + Penacony vertical Halovian crown
    starTopColor: 0xfff3c4,
    crownColor: 0xffd36b,

    // Classmate crystal ornaments (soft silver-cyan waiting -> radiant gold when illuminated)
    unlitNodeColor: 0x82d4ff,
    litNodeColor: 0xffdc6b,
    snowColor: 0xe6f4ff,

    bloomStrength: 0.74,
    bloomRadius: 0.52,
    bloomThreshold: 0.43,
  },
};

export const THEMES = {
  'astral-gold': MASTER_THEME,
};
