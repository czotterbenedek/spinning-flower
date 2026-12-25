import { buildRosesBouquet } from './blushRoses.js';
import { buildSunflowersBouquet } from './sunflowers.js';

/**
 * Registry of available 3D bouquets and their lazy-cached scene groups.
 */
export const BOUQUET_CATALOG = {
  'blush-roses': {
    subtitle: 'Blush Pink Roses',
    title: 'For You, Always',
    builder: buildRosesBouquet,
    group: null,
  },
  sunflowers: {
    subtitle: 'Sunlit Sunflowers',
    title: 'You Are My Sunshine',
    builder: buildSunflowersBouquet,
    group: null,
  },
};
