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
  /** Viewport width in pixels (if available) */
  width?: number
  /** Viewport height in pixels (if available) */
  height?: number
}

/** Configuration for map-canvas synchronization */
export interface SyncConfig {
  /** Map zoom level when canvas zoom equals 1.0 */
  baseMapZoom: number
  /** Initial map center - becomes the anchor point */
  initialCenter: LngLat
}

/** Anchor point that ties canvas origin to geographic coordinates */
export interface AnchorPoint {
  /** Geographic center when canvas is at scroll(0,0) zoom(1.0) */
  center: LngLat
  /** Mercator coordinates of the anchor */
  mercator: MercatorPoint
  /** Map zoom when canvas zoom = 1.0 */
  baseMapZoom: number
}

/** Debug sample for tracking sync state */
export interface DebugSample {
  canvas: CanvasViewState
  map: MapViewState
  timestamp: number
}

/** Calibration parameters for fine-tuning the sync */
export interface CalibrationParams {
  /** Multiplier for horizontal panning (default: 1.0) */
  panScaleX: number
  /** Multiplier for vertical panning (default: 1.0) */
  panScaleY: number
  /** Invert X axis (default: false) */
  invertX: boolean
  /** Invert Y axis (default: false) */
  invertY: boolean
  /** Multiplier for zoom (default: 1.0) */
  zoomScale: number
}

/** Default calibration values */
export const DEFAULT_CALIBRATION: CalibrationParams = {
  panScaleX: 0.5,
  panScaleY: 0.5,
  invertX: false,
  invertY: true,
  zoomScale: 1.0,
}
