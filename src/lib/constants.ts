/**
 * Constants for map-canvas synchronization
 */

/** Standard Web Mercator tile size in pixels */
export const TILE_SIZE = 256

/**
 * Map style URLs for light and dark modes.
 * - Light: OpenFreeMap Positron (clean, minimal style)
 * - Dark: CartoDB Dark Matter (dark theme style)
 */
export const MAP_STYLES = {
  light: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
} as const

/** Default map configuration */
export const DEFAULT_CONFIG = {
  /** Frankfurt, Germany */
  initialCenter: {
    lng: 8.237,
    lat: 50.08,
  },
  /** Base zoom level (canvas zoom 1.0 = this map zoom) */
  baseMapZoom: 14,
  /** Map tile style URL (light mode default) */
  mapStyle: MAP_STYLES.light,
} as const
