/**
 * Custom hook for synchronizing Excalidraw canvas with MapLibre map.
 *
 * This hook manages the state and transformations needed to keep
 * the canvas viewport and map viewport in sync.
 */

import type { CalibrationParams, CanvasViewState, DebugSample, LngLat, MapViewState, MercatorPoint, SyncConfig } from '../types'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_CONFIG } from '../lib/constants'
import { canvasToMapView, createAnchorMercator } from '../lib/coordinates'
import { DEFAULT_CALIBRATION } from '../types'

/** Maximum number of debug samples to keep */
const MAX_DEBUG_SAMPLES = 10

export interface UseMapCanvasSyncOptions {
  /** Map zoom level when canvas zoom equals 1.0 */
  baseMapZoom?: number
  /** Initial map center - becomes the anchor point */
  initialCenter?: LngLat
  /** Enable debug mode to track sync samples */
  debug?: boolean
}

export interface UseMapCanvasSyncReturn {
  /** Current map view state - pass to Map component */
  mapView: MapViewState
  /** Handler for Excalidraw canvas changes */
  handleCanvasChange: (canvasState: CanvasViewState) => void
  /** Reset to initial anchor position */
  resetToAnchor: () => void
  /** Debug samples (only populated if debug=true) */
  debugSamples: DebugSample[]
  /** Current canvas state (for debug display) */
  canvasState: CanvasViewState
  /** Sync configuration */
  config: SyncConfig
  /** Current calibration parameters */
  calibration: CalibrationParams
  /** Update calibration parameters */
  setCalibration: (params: Partial<CalibrationParams>) => void
}

/**
 * Hook to synchronize Excalidraw canvas with a map.
 *
 * Usage:
 * ```tsx
 * const { mapView, handleCanvasChange, calibration, setCalibration } = useMapCanvasSync({
 *   baseMapZoom: 14,
 *   initialCenter: { lng: 8.237, lat: 50.08 }
 * })
 *
 * return (
 *   <>
 *     <ExcalidrawCanvas onViewChange={handleCanvasChange} />
 *     <MapView viewState={mapView} />
 *   </>
 * )
 * ```
 */
export function useMapCanvasSync(options: UseMapCanvasSyncOptions = {}): UseMapCanvasSyncReturn {
  const {
    baseMapZoom = DEFAULT_CONFIG.baseMapZoom,
    initialCenter = DEFAULT_CONFIG.initialCenter,
    debug = false,
  } = options

  // Calibration state
  const [calibration, setCalibrationState] = useState<CalibrationParams>(DEFAULT_CALIBRATION)

  // Update calibration (merge partial updates)
  const setCalibration = useCallback((params: Partial<CalibrationParams>) => {
    setCalibrationState(prev => ({ ...prev, ...params }))
  }, [])

  // Memoize config to avoid unnecessary recalculations
  const config = useMemo<SyncConfig>(() => ({
    baseMapZoom,
    initialCenter,
  }), [baseMapZoom, initialCenter])

  // Calculate anchor point once at initialization
  const anchorMercator = useMemo<MercatorPoint>(
    () => createAnchorMercator(initialCenter),
    [initialCenter],
  )

  // Initial map view state
  const initialMapView = useMemo<MapViewState>(() => ({
    lng: initialCenter.lng,
    lat: initialCenter.lat,
    zoom: baseMapZoom,
  }), [initialCenter.lng, initialCenter.lat, baseMapZoom])

  // Current map view state
  const [mapView, setMapView] = useState<MapViewState>(initialMapView)

  // Track current canvas state (for debug display)
  const [canvasState, setCanvasState] = useState<CanvasViewState>({
    scrollX: 0,
    scrollY: 0,
    zoom: 1,
  })

  // Debug samples (using ref to avoid re-renders)
  const debugSamplesRef = useRef<DebugSample[]>([])
  const [debugSamples, setDebugSamples] = useState<DebugSample[]>([])

  /**
   * Handle canvas state changes from Excalidraw.
   * Transforms canvas coordinates to map coordinates and updates state.
   */
  const handleCanvasChange = useCallback((newCanvasState: CanvasViewState) => {
    // Update canvas state for debug display
    setCanvasState(newCanvasState)

    // Transform canvas state to map view with calibration
    const newMapView = canvasToMapView(newCanvasState, anchorMercator, baseMapZoom, calibration)

    // Update map view
    setMapView(newMapView)

    // Record debug sample if enabled
    if (debug) {
      const sample: DebugSample = {
        canvas: newCanvasState,
        map: newMapView,
        timestamp: Date.now(),
      }

      debugSamplesRef.current = [
        ...debugSamplesRef.current.slice(-(MAX_DEBUG_SAMPLES - 1)),
        sample,
      ]
      setDebugSamples(debugSamplesRef.current)
    }
  }, [anchorMercator, baseMapZoom, calibration, debug])

  /**
   * Reset to the initial anchor position.
   */
  const resetToAnchor = useCallback(() => {
    setMapView(initialMapView)
    setCanvasState({ scrollX: 0, scrollY: 0, zoom: 1 })
    debugSamplesRef.current = []
    setDebugSamples([])
  }, [initialMapView])

  /**
   * Recalculate map view when calibration changes.
   * This ensures the map updates immediately when adjusting calibration dials.
   */
  useEffect(() => {
    const newMapView = canvasToMapView(canvasState, anchorMercator, baseMapZoom, calibration)
    setMapView(newMapView)
  }, [calibration, canvasState, anchorMercator, baseMapZoom])

  return {
    mapView,
    handleCanvasChange,
    resetToAnchor,
    debugSamples,
    canvasState,
    config,
    calibration,
    setCalibration,
  }
}
