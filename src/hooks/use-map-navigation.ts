/**
 * useMapNavigation hook - Handles map pan and zoom via mouse/keyboard.
 *
 * Navigation model:
 * - Middle mouse button (scroll wheel drag): Pan the map
 * - Ctrl + scroll wheel: Zoom the map
 */

import { useEffect, useRef } from 'react'

import type { MapViewState, MercatorPoint } from '../types'

import { TILE_SIZE } from '../lib/constants'
import { lngLatToMercator, mercatorToLngLat } from '../lib/coordinates'

/** Sensitivity for scroll wheel zoom (zoom change per pixel of scroll) */
const ZOOM_SENSITIVITY = 0.01

/** Pan speed multiplier (lower = slower panning) */
const PAN_SPEED = 0.5

/** Minimum zoom level */
const MIN_ZOOM = 1

/** Maximum zoom level */
const MAX_ZOOM = 20

/** Minimum pixel movement to trigger pan */
const MIN_PAN_DELTA = 1

export interface UseMapNavigationOptions {
  /** Current map view state */
  mapView: MapViewState
  /** Callback when map view changes */
  onMapViewChange: (mapView: MapViewState) => void
}

/**
 * Hook to handle map navigation via middle-mouse pan and ctrl+scroll zoom.
 *
 * Usage:
 * ```tsx
 * useMapNavigation({
 *   mapView,
 *   onMapViewChange: setMapView,
 * })
 * ```
 */
export const useMapNavigation = ({ mapView, onMapViewChange }: UseMapNavigationOptions): void => {
  // Track panning state
  const isPanningRef = useRef(false)
  const lastMousePosRef = useRef({ x: 0, y: 0 })

  // Keep mapView in ref for event handlers (avoids stale closures)
  const mapViewRef = useRef(mapView)
  mapViewRef.current = mapView

  // Handle middle mouse button for panning
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      // Middle mouse button (button 1)
      if (e.button === 1) {
        e.preventDefault()
        e.stopPropagation()
        isPanningRef.current = true
        lastMousePosRef.current = { x: e.clientX, y: e.clientY }
      }
    }

    const handlePointerMove = (e: PointerEvent) => {
      if (!isPanningRef.current)
        return

      const deltaX = e.clientX - lastMousePosRef.current.x
      const deltaY = e.clientY - lastMousePosRef.current.y
      lastMousePosRef.current = { x: e.clientX, y: e.clientY }

      // Skip tiny movements
      if (Math.abs(deltaX) < MIN_PAN_DELTA && Math.abs(deltaY) < MIN_PAN_DELTA)
        return

      const currentZoom = mapViewRef.current.zoom

      // Convert pixel delta to mercator delta
      const worldSize = TILE_SIZE * 2 ** currentZoom
      const mercatorDeltaX = (deltaX / worldSize) * PAN_SPEED
      const mercatorDeltaY = (deltaY / worldSize) * PAN_SPEED

      // Get current position in mercator
      const currentMercator: MercatorPoint = lngLatToMercator({
        lng: mapViewRef.current.lng,
        lat: mapViewRef.current.lat,
      })

      // Apply delta (negative because dragging right should move map left)
      const newMercator: MercatorPoint = {
        x: currentMercator.x - mercatorDeltaX,
        y: currentMercator.y - mercatorDeltaY,
      }

      // Convert back to lng/lat
      const newLngLat = mercatorToLngLat(newMercator)

      onMapViewChange({
        ...mapViewRef.current,
        lng: newLngLat.lng,
        lat: newLngLat.lat,
      })
    }

    const handlePointerUp = (e: PointerEvent) => {
      if (e.button === 1) {
        isPanningRef.current = false
      }
    }

    const handlePointerLeave = () => {
      isPanningRef.current = false
    }

    // Use capture phase to intercept before other handlers
    document.addEventListener('pointerdown', handlePointerDown, { capture: true })
    document.addEventListener('pointermove', handlePointerMove, { capture: true })
    document.addEventListener('pointerup', handlePointerUp, { capture: true })
    document.addEventListener('pointerleave', handlePointerLeave)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, { capture: true })
      document.removeEventListener('pointermove', handlePointerMove, { capture: true })
      document.removeEventListener('pointerup', handlePointerUp, { capture: true })
      document.removeEventListener('pointerleave', handlePointerLeave)
    }
  }, [onMapViewChange])

  // Handle Ctrl+scroll for zooming
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault()

        const zoomDelta = -e.deltaY * ZOOM_SENSITIVITY
        const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, mapViewRef.current.zoom + zoomDelta))

        onMapViewChange({
          ...mapViewRef.current,
          zoom: newZoom,
        })
      }
    }

    // Must use { passive: false } to allow preventDefault
    window.addEventListener('wheel', handleWheel, { passive: false })

    return () => {
      window.removeEventListener('wheel', handleWheel)
    }
  }, [onMapViewChange])
}
