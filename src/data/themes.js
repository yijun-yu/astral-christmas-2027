/**
 * Three unmistakably distinct HoYoverse-inspired luminous color worlds:
 * 1. 星穹冰雪 (Astral Frost): Deep Royal Indigo + Aurora Cyan + Silver-Ice Halos & Champagne Gold Silk
 * 2. 琉璃黑金 (Penacony Imperial Gold): Deep Royal Plum-Velvet + Blinding Molten Gold Halos & Violet-Amber Silk
 * 3. 圣夜绯金 (Velvet Noël): Rich Burgundy-Crimson Night + Candlelit Gold Halos & Ruby-Emerald Silk
 */
export const THEMES = {
  astral: {
    id: 'astral',
    name: '星穹冰雪',
    tagline: '星穹凝霜 · 蓝银星环与极光丝带编织的冰雪圣树',
    three: {
      bgTop: 0x07122b,
      bgMid: 0x0e224d,
      bgHorizon: 0x1a3f7a,
      fogColor: 0x0b1a3a,
      fogDensity: 0.015,
      backdropGlow: 0x2563eb,

      // Halo rings & silk ribbons
      haloPrimary: 0x8be9ff,
      haloSecondary: 0xf7dc92,
      haloAccent: 0xe0f7ff,
      ribbonA: 0x6ce5ff,
      ribbonB: 0xffe08a,

      // Mist stardust & canopy
      mistLow: 0x1d6fb8,
      mistHigh: 0x8ce8ff,
      mistTip: 0xf0fbff,

      // Aurora curtain
      auroraA: 0x1d4ed8,
      auroraB: 0x38bdf8,
      auroraC: 0xa78bfa,

      // Floor astrolabe & summit
      astrolabeColor: 0x9cd8ff,
      astrolabeAccent: 0xf5d682,
      coreBeamColor: 0x67e8f9,
      starTopColor: 0xfff3c4,
      crownColor: 0x9be7ff,

      // Classmate crystal nodes
      unlitNodeColor: 0x7dd3fc,
      litNodeColor: 0xffe078,
      snowColor: 0xdcf4ff,

      bloomStrength: 0.72,
      bloomRadius: 0.5,
      bloomThreshold: 0.44,
    },
  },
  obsidian: {
    id: 'obsidian',
    name: '琉璃黑金',
    tagline: '匹诺康尼鎏金 · 深紫丝绒穹顶下的神圣光环圣殿',
    three: {
      bgTop: 0x12091c,
      bgMid: 0x231133,
      bgHorizon: 0x452048,
      fogColor: 0x1a0d26,
      fogDensity: 0.015,
      backdropGlow: 0x8b4c20,

      // Halo rings & silk ribbons (Molten Penacony Gold + Royal Violet)
      haloPrimary: 0xffcf63,
      haloSecondary: 0xc882ff,
      haloAccent: 0xfff0be,
      ribbonA: 0xffd268,
      ribbonB: 0xb774f5,

      // Mist stardust
      mistLow: 0x6b2f8a,
      mistHigh: 0xe6a845,
      mistTip: 0xfff0c4,

      // Aurora / Cathedral Nebula
      auroraA: 0x5b21b6,
      auroraB: 0xd99438,
      auroraC: 0x9d3c72,

      // Floor astrolabe & summit
      astrolabeColor: 0xf5c962,
      astrolabeAccent: 0xc084fc,
      coreBeamColor: 0xffcb5c,
      starTopColor: 0xffeaa3,
      crownColor: 0xffcf60,

      // Classmate crystal nodes
      unlitNodeColor: 0xc084fc,
      litNodeColor: 0xffd86b,
      snowColor: 0xffe9ba,

      bloomStrength: 0.76,
      bloomRadius: 0.54,
      bloomThreshold: 0.42,
    },
  },
  velvet: {
    id: 'velvet',
    name: '圣夜绯金',
    tagline: '绯绒烛金 · 勃艮第红丝绒与璀璨金环的圣诞盛典',
    three: {
      bgTop: 0x1a060e,
      bgMid: 0x360d1c,
      bgHorizon: 0x5c182c,
      fogColor: 0x240914,
      fogDensity: 0.015,
      backdropGlow: 0xa61c3c,

      // Halo rings & silk ribbons (Festive Ruby Crimson + Warm Champagne Gold + Emerald glint)
      haloPrimary: 0xff6b82,
      haloSecondary: 0xffd36e,
      haloAccent: 0xffe6b3,
      ribbonA: 0xff5e78,
      ribbonB: 0xffd670,

      // Mist stardust (Festive ruby + emerald evergreen whisper + gold)
      mistLow: 0x0f7655,
      mistHigh: 0xf43f5e,
      mistTip: 0xffe8a8,

      // Aurora / Warm Velvet Glow
      auroraA: 0x9f1239,
      auroraB: 0xe09f3e,
      auroraC: 0x10b981,

      // Floor astrolabe & summit
      astrolabeColor: 0xffcc68,
      astrolabeAccent: 0xff6b82,
      coreBeamColor: 0xff7a8e,
      starTopColor: 0xfff0b5,
      crownColor: 0xffcf6b,

      // Classmate crystal nodes
      unlitNodeColor: 0x4ade9e,
      litNodeColor: 0xffe074,
      snowColor: 0xffe8de,

      bloomStrength: 0.74,
      bloomRadius: 0.52,
      bloomThreshold: 0.43,
    },
  },
};

export const THEME_ORDER = ['astral', 'obsidian', 'velvet'];
