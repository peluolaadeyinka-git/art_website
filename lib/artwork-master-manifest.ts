/* Auto-generated list of private artwork master files (relative to private/artwork-masters). */
export const ARTWORK_MASTER_PATHS: readonly string[] = [
  '1 dark-embracing-couple-rear-white-bg.jpg',
  '1dark-embracing-couple-front-white-bg.jpg',
  '20211102_144309.jpg',
  '20211102_145502.jpg',
  '20211102_145745.jpg',
  '20211115_140118.jpg',
  '20211115_140817.jpg',
  '20220504_003701.jpg',
  '5816705996485759515.jpg',
  'IMG_20200120_093440_2.jpg',
  'IMG_20200229_142448.jpg',
  'IMG_20200229_143624_2.jpg',
  'IMG_20200229_143638_2.jpg',
  'IMG_20200229_143652_2.jpg',
  'Shop/img_114870910671334.jpg',
  'Shop/img_175781994427526.jpg',
  'Shop/painting_twin_figures_living_room_zoom_1797318800001.9ad18673.jpg',
  'abstract-seated-terracotta-front-white-bg (1).jpg',
  'abstract-seated-terracotta-side-white-bg.jpg',
  'angular-carved-bust-plinth-front-white-bg.jpg',
  'angular-carved-bust-plinth-profile-white-bg.jpg',
  'angular-carved-bust-plinth-rear-white-bg.jpg',
  'angular-carved-bust-plinth-three-quarter-rear-white-bg.jpg',
  'artwork_botanical_etching_1796458022306.jpg',
  'artwork_monolith_canvas_1796458024573.jpg',
  'artwork_oil_horizon_1796458024395.jpg',
  'bowed-carved-wood-bust-white-bg.jpg',
  'braided-collar-bust-front-white-bg.jpg',
  'braided-collar-bust-profile-white-bg.jpg',
  'carved-wood-torso-back-white-bg.jpg',
  'carved-wood-torso-front-white-bg.jpg',
  'crested-coiffure-bust-white-bg.jpg',
  'crested-relief-mask-white-bg.jpg',
  'crimson-gele-portrait-black-mount.jpg',
  'dancers-drummer-relief-white-bg.jpg',
  'dark-embracing-couple-front-white-bg.jpg',
  'dark-embracing-couple-rear-white-bg.jpg',
  'embracing-terracotta-profile-white-bg.jpg',
  'embracing-terracotta-rear-white-bg.jpg',
  'five-ceremonial-busts-living-room-wall.jpg',
  'five-ceremonial-busts-relief-white-bg.jpg',
  'formation of life.jpg',
  'horn-blower-relief-white-bg.jpg',
  'img_378975951852305.jpg',
  'img_378976441999388.jpg',
  'img_435267448241196.jpg',
  'img_435267708186456.jpg',
  'img_435267907195467.jpg',
  'img_435268122871769.jpg',
  'img_435268363521821.jpg',
  'img_435268566379529.jpg',
  'img_435268815393435.jpg',
  'img_435269027696143.jpg',
  'img_435269224235049.jpg',
  'lattice-crowned-maternity-terracotta-white-bg.jpg',
  'market-produce-seller-black-mount.jpg',
  'market-street-sunset-black-mount.jpg',
  'mother-baby-basket-front-white-bg.jpg',
  'mother-baby-basket-profile-white-bg.jpg',
  'musicians-vessel-bearers-black-mount.jpg',
  'ochre-village-street-black-mount.jpg',
  'planting-farmers-watercolor-black-mount.jpg',
  'portrait-head-bust-front-white-bg.jpg',
  'portrait-head-bust-profile-white-bg.jpg',
  'sculpture-white-background.jpg',
  'seated-figure-tree-stump-angled-1200x1200.jpg',
  'seated-figure-tree-stump-white-bg.jpg',
  'seated-maternity-figure-plinth-front-white-bg.jpg',
  'seated-maternity-figure-plinth-three-quarter-white-bg.jpg',
  'swans-in-turbulent-water-black-mount.jpg',
  'talking-drum-player-front-right-white-bg.jpg',
  'talking-drum-player-white-bg.jpg',
  'talking-drummers-duet-black-mount.jpg',
  'terracotta-beaded-crown-mask-white-bg.jpg',
  'terracotta-frogs-close-white-bg.jpg',
  'terracotta-pointed-cap-mask-white-bg.jpg',
  'three-figures-beneath-tree-white-bg.jpg',
  'upward-gaze-elongated-bust-white-bg.jpg',
] as const;

const ARTWORK_MASTER_SET = new Set<string>(ARTWORK_MASTER_PATHS);

/**
 * Map legacy public artwork paths to the high-quality display image route.
 * Original, full-resolution masters are kept privately and are never served directly.
 */
export function displayImageSrc(src: string): string {
  if (!src.startsWith('/images/')) return src;
  const relativePath = src.slice('/images/'.length);
  if (!ARTWORK_MASTER_SET.has(relativePath)) return src;
  return `/api/artwork/${relativePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')}`;
}
