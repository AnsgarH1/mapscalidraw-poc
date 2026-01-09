/**
 * Shared TypeScript types for the map-canvas synchronization
 */

/** Geographic coordinates (WGS84) */
export interface LngLat {
  lng: number
  lat: number
}

/** Normalized Web Mercator coordinates (0-1 range) */
export interface MercatorPoint {
  x: number // 0 = 180°W, 0.5 = 0°, 1 = 180°E
  y: number // 0 = 85°N, 0.5 = 0°, 1 = 85°S
}

/** Map view state */
export interface MapViewState {
  lng: number
  lat: number
  zoom: number
}

/** Excalidraw canvas view state */
export interface CanvasViewState {
  scrollX: number
  scrollY: number
  zoom: number
  /** Optional viewport dimensions (used for canvasToMapView conversion) */
  width?: number
  height?: number
}

/** Calibration parameters for coordinate conversion */
export interface CalibrationParams {
  /** Scale factor for zoom conversion */
  zoomScale: number
  /** Scale factor for pan conversion */
  panScale: number
}

/** Default calibration values */
export const DEFAULT_CALIBRATION: CalibrationParams = {
  zoomScale: 1.0,
  panScale: 0.5,
}
