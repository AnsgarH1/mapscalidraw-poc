/**
 * Coordinate transformation functions using MapLibre's MercatorCoordinate.
 *
 * By using MapLibre's built-in projection, we guarantee our math matches
 * exactly what the map uses internally.
 */

import type { CalibrationParams, CanvasViewState, LngLat, MapViewState, MercatorPoint } from '../types'
import { MercatorCoordinate } from 'maplibre-gl'
import { DEFAULT_CALIBRATION } from '../types'
import { TILE_SIZE } from './constants'

/**
 * Convert geographic coordinates to normalized Mercator (0-1 range).
 * Uses MapLibre's MercatorCoordinate for exact compatibility.
 */
export function lngLatToMercator(lngLat: LngLat): MercatorPoint {
  const coord = MercatorCoordinate.fromLngLat(lngLat)
  return { x: coord.x, y: coord.y }
}

/**
 * Convert normalized Mercator coordinates to geographic coordinates.
 * Uses MapLibre's MercatorCoordinate for exact compatibility.
 */
export function mercatorToLngLat(mercator: MercatorPoint): LngLat {
  const coord = new MercatorCoordinate(mercator.x, mercator.y, 0)
  const lngLat = coord.toLngLat()
  return { lng: lngLat.lng, lat: lngLat.lat }
}

/**
 * Calculate the world size in pixels at a given zoom level.
 *
 * At zoom 0, the world is TILE_SIZE pixels wide.
 * Each zoom level doubles the size.
 */
export function getWorldSize(zoom: number): number {
  return TILE_SIZE * 2 ** zoom
}

/**
 * Convert canvas zoom (linear, 1.0 = 100%) to map zoom (exponential).
 *
 * @param canvasZoom - Excalidraw zoom value (e.g., 0.5, 1.0, 2.0)
 * @param baseMapZoom - Map zoom level when canvas zoom = 1.0
 * @param zoomScale - Calibration multiplier for zoom (default: 1.0)
 * @returns Map zoom level
 */
export function canvasToMapZoom(canvasZoom: number, baseMapZoom: number, zoomScale: number = 1.0): number {
  return baseMapZoom + Math.log2(canvasZoom) * zoomScale
}

/**
 * Convert map zoom to canvas zoom.
 *
 * Inverse of canvasToMapZoom.
 */
export function mapToCanvasZoom(mapZoom: number, baseMapZoom: number): number {
  return 2 ** (mapZoom - baseMapZoom)
}

/**
 * Convert Excalidraw canvas state to map view state.
 *
 * This is the inverse of mapToCanvasView.
 * 
 * From mapToCanvasView:
 *   canvasPointX = (mercator.x - anchor.x) * worldSize / panScale
 *   scrollX = viewportCenterX / zoom - canvasPointX
 *
 * Inverting:
 *   canvasPointX = viewportCenterX / zoom - scrollX
 *   mercator.x = anchor.x + canvasPointX * panScale / worldSize
 *
 * @param canvasState - Current Excalidraw viewport state
 * @param anchorMercator - Mercator coordinates of the anchor point (canvas origin)
 * @param baseMapZoom - Map zoom when canvas zoom = 1.0
 * @param calibration - Calibration parameters (zoomScale used for zoom conversion)
 */
export function canvasToMapView(
  canvasState: CanvasViewState,
  anchorMercator: MercatorPoint,
  baseMapZoom: number,
  calibration: CalibrationParams = DEFAULT_CALIBRATION,
): MapViewState {
  const { scrollX, scrollY, zoom: canvasZoom, width, height } = canvasState
  const { zoomScale } = calibration

  // Calculate map zoom
  const mapZoom = canvasToMapZoom(canvasZoom, baseMapZoom, zoomScale)

  // Calculate viewport center (in screen pixels)
  const viewportCenterX = (width || 0) / 2
  const viewportCenterY = (height || 0) / 2

  // Calculate canvas point at viewport center
  // From Excalidraw: scrollX = viewportCenterX / zoom - canvasPointX
  // Therefore: canvasPointX = viewportCenterX / zoom - scrollX
  const canvasPointX = viewportCenterX / canvasZoom - scrollX
  const canvasPointY = viewportCenterY / canvasZoom - scrollY

  // Convert canvas point to mercator coordinates
  const baseWorldSize = getWorldSize(baseMapZoom)
  const panScale = 0.5  // From calibration
  
  // canvasPointX = (mercator.x - anchor.x) * worldSize / panScale
  // mercator.x = anchor.x + canvasPointX * panScale / worldSize
  const mercatorX = anchorMercator.x + canvasPointX * panScale / baseWorldSize
  const mercatorY = anchorMercator.y + canvasPointY * panScale / baseWorldSize

  // DEBUG
  console.log('canvasToMapView:', {
    scroll: `(${scrollX.toFixed(0)}, ${scrollY.toFixed(0)})`,
    canvasPoint: `(${canvasPointX.toFixed(0)}, ${canvasPointY.toFixed(0)})`,
    zoom: canvasZoom.toFixed(3),
    viewportCenter: `(${viewportCenterX}, ${viewportCenterY})`,
  })

  // Convert to geographic coordinates using MapLibre
  const { lng, lat } = mercatorToLngLat({ x: mercatorX, y: mercatorY })

  return { lng, lat, zoom: mapZoom }
}

/**
 * Convert map view state to canvas state.
 *
 * This is the PRIMARY transformation for the map-driven approach.
 * Map is source of truth, canvas follows.
 *
 * KEY INSIGHT from Excalidraw source (scene/zoom.ts):
 *   scrollX = viewportCenterX / zoom - canvasPointX
 *   
 * This means the canvas point at viewport center is:
 *   canvasPointX = viewportCenterX / zoom - scrollX
 *
 * For our use case:
 * 1. The anchor point (initialCenter) is at canvas origin (0,0)
 * 2. When map shows a different location, we calculate where that location
 *    would be in canvas coordinates
 * 3. Then we compute scrollX/Y to center that canvas point on screen
 *
 * @param mapState - Current map view state
 * @param anchorMercator - Mercator coordinates of the anchor point (canvas origin)
 * @param baseMapZoom - Map zoom when canvas zoom = 1.0
 * @param viewportSize - Size of the viewport in pixels
 */
export function mapToCanvasView(
  mapState: MapViewState,
  anchorMercator: MercatorPoint,
  baseMapZoom: number,
  viewportSize?: { width: number; height: number },
): CanvasViewState {
  const { lng, lat, zoom: mapZoom } = mapState

  // Calculate canvas zoom: mapZoom = baseMapZoom + log2(canvasZoom)
  const canvasZoom = mapToCanvasZoom(mapZoom, baseMapZoom)

  // Get current map center in mercator coordinates
  const currentMercator = lngLatToMercator({ lng, lat })

  // Calculate the canvas coordinates of the current map center
  // The anchor point is at canvas origin (0,0)
  // Moving EAST (increasing lng/mercator.x) should move to POSITIVE canvas X
  // Moving SOUTH (increasing mercator.y due to Web Mercator) should move to POSITIVE canvas Y
  const baseWorldSize = getWorldSize(baseMapZoom)
  const panScale = 0.5  // From calibration: canvas pixels = mercator * worldSize / panScale
  
  // Canvas coordinates of the map center point
  // Note: Web Mercator Y increases southward, canvas Y increases downward, so no flip needed
  const canvasPointX = (currentMercator.x - anchorMercator.x) * baseWorldSize / panScale
  const canvasPointY = (currentMercator.y - anchorMercator.y) * baseWorldSize / panScale

  // Now calculate scroll values to center this canvas point on screen
  // From Excalidraw: scrollX = viewportCenterX / zoom - canvasPointX
  const viewportCenterX = (viewportSize?.width ?? 0) / 2
  const viewportCenterY = (viewportSize?.height ?? 0) / 2

  const scrollX = viewportCenterX / canvasZoom - canvasPointX
  const scrollY = viewportCenterY / canvasZoom - canvasPointY

  console.log('mapToCanvasView:', {
    mapCenter: `(${lng.toFixed(4)}, ${lat.toFixed(4)})`,
    mercatorDelta: `(${(currentMercator.x - anchorMercator.x).toFixed(6)}, ${(currentMercator.y - anchorMercator.y).toFixed(6)})`,
    canvasPoint: `(${canvasPointX.toFixed(0)}, ${canvasPointY.toFixed(0)})`,
    viewportCenter: `(${viewportCenterX}, ${viewportCenterY})`,
    scroll: `(${scrollX.toFixed(0)}, ${scrollY.toFixed(0)})`,
    zoom: canvasZoom.toFixed(3),
  })

  return { scrollX, scrollY, zoom: canvasZoom }
}

/**
 * Create an anchor point from initial map configuration.
 * Uses MapLibre's MercatorCoordinate for exact compatibility.
 */
export function createAnchorMercator(center: LngLat): MercatorPoint {
  return lngLatToMercator(center)
}
