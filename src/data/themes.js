/**
 * Authentic NASA / JWST Deep-Space Spiral Galaxy Theme
 * Inspired by ESO 360° Milky Way, JWST Carina Nebula, M51 Whirlpool Galaxy, and NGC 2264 Christmas Tree Cluster.
 */
export const MASTER_THEME = {
  id: 'jwst-galaxy',
  name: '深空星系圣树',
  tagline: '深空星海 · 两万颗恒星与宇宙尘埃编织的螺旋星系圣树',
  three: {
    bgColor: 0x02040a,
    // Calibrated cinema optical bloom: bright stars & plasma engine gleam while planets keep razor-crisp bands!
    bloomStrength: 0.36,
    bloomRadius: 0.42,
    bloomThreshold: 0.78,
    unlitNodeColor: 0x9ecaff,
    litNodeColor: 0xffdc82,
  },
};

export const THEMES = {
  'jwst-galaxy': MASTER_THEME,
};
