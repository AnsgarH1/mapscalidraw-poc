/**
 * Constants for map-canvas synchronization
 */

import type { StyleSpecification } from 'maplibre-gl'

/** Standard Web Mercator tile size in pixels */
export const TILE_SIZE = 256

/**
 * Scale factor for converting between mercator and canvas coordinates.
 * Derived from calibration: canvas pixels = mercator delta * worldSize / PAN_SCALE
 */
export const PAN_SCALE = 0.5

/** Map style identifiers */
export type MapStyleId = 'light' | 'dark' | 'satellite'

/** Map style definition */
export interface MapStyleDef {
  id: MapStyleId
  label: string
  /** MapLibre style URL or inline style object */
  style: string | StyleSpecification
}

/**
 * ESRI World Imagery raster tile style for MapLibre.
 * Attribution: Esri, Maxar, Earthstar Geographics, and the GIS User Community
 */
const ESRI_SATELLITE_STYLE: StyleSpecification = {
  version: 8,
  name: 'ESRI World Imagery',
  sources: {
    'esri-satellite': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      attribution: '&copy; Esri, Maxar, Earthstar Geographics, GIS Community',
    },
  },
  layers: [
    {
      id: 'esri-satellite-layer',
      type: 'raster',
      source: 'esri-satellite',
      minzoom: 0,
      maxzoom: 22,
    },
  ],
}

/**
 * Available map styles.
 * - Light: OpenFreeMap Positron (clean, minimal style)
 * - Dark: CartoDB Dark Matter (dark theme style)
 * - Satellite: ESRI World Imagery (aerial/satellite view)
 */
export const MAP_STYLES: Record<MapStyleId, MapStyleDef> = {
  light: {
    id: 'light',
    label: 'Light',
    style: 'https://tiles.openfreemap.org/styles/positron',
  },
  dark: {
    id: 'dark',
    label: 'Dark',
    style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
  },
  satellite: {
    id: 'satellite',
    label: 'Satellite',
    style: ESRI_SATELLITE_STYLE,
  },
}

/** Default map configuration */
export const DEFAULT_CONFIG = {
  /** Frankfurt, Germany */
  initialCenter: {
    lng: 8.237,
    lat: 50.08,
  },
  /** Base zoom level (canvas zoom 1.0 = this map zoom) */
  baseMapZoom: 14,
  /** Default map style */
  defaultMapStyle: 'light' as MapStyleId,
} as const
