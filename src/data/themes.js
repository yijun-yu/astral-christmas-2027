/**
 * Unified Signature Master Theme (方案 A · 唯一终极主视觉):
 * Calibrated for rich saturated champagne gold & crystalline sapphire-ice luminance
 * with ZERO neon whiteout and silky 60fps performance on classroom laptops.
 */
export const MASTER_THEME = {
  id: 'astral-gold',
  name: '星穹鎏金圣夜',
  tagline: '星穹鎏金 · 每一道光环都映照一位同行者',
  three: {
    // Rich luminous royal midnight-indigo sky (high contrast, zero pitch-black void)
    bgTop: 0x060e24,
    bgMid: 0x0f1f46,
    bgHorizon: 0x1d3468,
    bgCenterAura: 0x264b8f,
    fogColor: 0x0b1634,
    fogDensity: 0.012,

    // Refined metallic champagne gold & crystalline starlight cyan (zero clipping to white!)
    haloPrimary: 0xe8bc62,
    haloSecondary: 0x5cc9f5,
    haloAccent: 0xffebb8,

    // Gossamer translucent silk light ribbons
    ribbonA: 0xe6b95e,
    ribbonB: 0x58c7f2,

    // Sparkling stardust canopy veil
    mistLow: 0x1e5c9c,
    mistHigh: 0x72d0f5,
    mistTip: 0xffe8b0,

    // Soft sweeping Aurora curtain behind the tree
    auroraA: 0x1e3a8a,
    auroraB: 0x0ea5e9,
    auroraC: 0x8b5cf6,

    // Engraved Astrolabe sanctuary floor & subtle center spire
    astrolabeColor: 0x7ec8f2,
    astrolabeAccent: 0xe8be66,
    coreBeamColor: 0x72c8f0,

    // Summit Star of Bethlehem + Penacony vertical Halovian crown
    starTopColor: 0xffe69c,
    crownColor: 0xebc068,

    // Classmate crystal ornaments
    unlitNodeColor: 0x7bcff5,
    litNodeColor: 0xffd25e,
    snowColor: 0xdcf0ff,

    // Restrained cinema-grade bloom: ONLY true highlights & starlight sparkles bloom!
    bloomStrength: 0.36,
    bloomRadius: 0.42,
    bloomThreshold: 0.8,
  },
};

export const THEMES = {
  'astral-gold': MASTER_THEME,
};
