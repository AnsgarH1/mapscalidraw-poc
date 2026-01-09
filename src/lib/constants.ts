/**
 * Constants for map-canvas synchronization
 */

/** Standard Web Mercator tile size in pixels */
export const TILE_SIZE = 256

/** Default map configuration */
export const DEFAULT_CONFIG = {
  /** Frankfurt, Germany */
  initialCenter: {
    lng: 8.237,
    lat: 50.08,
  },
  /** Base zoom level (canvas zoom 1.0 = this map zoom) */
  baseMapZoom: 14,
  /** Map tile style URL */
  mapStyle: 'https://tiles.openfreemap.org/styles/positron',
} as const
