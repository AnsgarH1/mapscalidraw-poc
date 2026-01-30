/**
 * Map store - Manages map view state and coordinate transformations.
 *
 * This is the source of truth for the map-driven navigation model.
 * Canvas view is computed from map view.
 */

import { create } from 'zustand'

import type { CanvasViewState, MapViewState } from '@/types'

import { DEFAULT_CONFIG, TILE_SIZE } from '@/lib/constants'
import { lngLatToMercator, mapToCanvasView, mercatorToLngLat } from '@/lib/coordinates'

// Pan speed multiplier for mouse drag
const PAN_SPEED = 0.5

interface MapState {
  // Core state
  view: MapViewState
  viewportSize: { width: number, height: number }
  isLocating: boolean
}

interface MapActions {
  // State setters
  setView: (view: MapViewState) => void
  setViewportSize: (width: number, height: number) => void

  // Navigation actions
  pan: (deltaX: number, deltaY: number, speed?: number) => void
  panFromCanvas: (deltaX: number, deltaY: number) => void
  zoom: (delta: number) => void
  scrollToCanvasPoint: (canvasCenterX: number, canvasCenterY: number) => void

  // Geolocation
  locateUser: () => void
}

// Calculate anchor point from default config
const anchorMercator = lngLatToMercator(DEFAULT_CONFIG.initialCenter)

export const useMapStore = create<MapState & MapActions>((set, get) => ({
  // Initial state
  view: {
    lng: DEFAULT_CONFIG.initialCenter.lng,
    lat: DEFAULT_CONFIG.initialCenter.lat,
    zoom: DEFAULT_CONFIG.baseMapZoom,
  },
  viewportSize: {
    width: window.innerWidth,
    height: window.innerHeight,
  },
  isLocating: false,

  // Actions
  setView: view => set({ view }),

  setViewportSize: (width, height) => set({ viewportSize: { width, height } }),

  pan: (deltaX, deltaY, speed = PAN_SPEED) => {
    const { view } = get()
    const currentZoom = view.zoom

    // Convert pixel delta to mercator delta
    const worldSize = TILE_SIZE * 2 ** currentZoom
    const mercatorDeltaX = (deltaX / worldSize) * speed
    const mercatorDeltaY = (deltaY / worldSize) * speed

    // Get current position in mercator and apply delta
    const currentMercator = lngLatToMercator({ lng: view.lng, lat: view.lat })
    const newMercator = {
      x: currentMercator.x - mercatorDeltaX,
      y: currentMercator.y - mercatorDeltaY,
    }

    // Convert back to lng/lat
    const newLngLat = mercatorToLngLat(newMercator)

    set({
      view: {
        ...view,
        lng: newLngLat.lng,
        lat: newLngLat.lat,
      },
    })
  },

  panFromCanvas: (deltaX, deltaY) => {
    // Convert canvas delta to map movement
    // Uses the inverse of the map-to-canvas conversion
    const panScale = 0.5
    const baseWorldSize = TILE_SIZE * 2 ** DEFAULT_CONFIG.baseMapZoom

    const mercatorDeltaX = (deltaX * panScale) / baseWorldSize
    const mercatorDeltaY = (deltaY * panScale) / baseWorldSize

    const { view } = get()
    const currentMercator = lngLatToMercator({ lng: view.lng, lat: view.lat })

    const newMercator = {
      x: currentMercator.x - mercatorDeltaX,
      y: currentMercator.y - mercatorDeltaY,
    }

    const newLngLat = mercatorToLngLat(newMercator)

    set({
      view: {
        ...view,
        lng: newLngLat.lng,
        lat: newLngLat.lat,
      },
    })
  },

  zoom: (delta) => {
    const { view } = get()
    const newZoom = Math.max(1, Math.min(20, view.zoom + delta))

    set({
      view: {
        ...view,
        zoom: newZoom,
      },
    })
  },

  scrollToCanvasPoint: (canvasCenterX, canvasCenterY) => {
    // Convert canvas coordinates back to mercator
    const baseWorldSize = TILE_SIZE * 2 ** DEFAULT_CONFIG.baseMapZoom
    const panScale = 0.5

    const mercatorX = anchorMercator.x + canvasCenterX * panScale / baseWorldSize
    const mercatorY = anchorMercator.y + canvasCenterY * panScale / baseWorldSize

    // Convert to geographic coordinates
    const { lng, lat } = mercatorToLngLat({ x: mercatorX, y: mercatorY })

    const { view } = get()
    set({
      view: {
        ...view,
        lng,
        lat,
      },
    })
  },

  locateUser: () => {
    if (!navigator.geolocation) {
      console.error('Geolocation is not supported by this browser')
      return
    }

    set({ isLocating: true })

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { view } = get()
        set({
          view: {
            ...view,
            lng: position.coords.longitude,
            lat: position.coords.latitude,
          },
          isLocating: false,
        })
      },
      (error) => {
        console.error('Geolocation error:', error.message)
        set({ isLocating: false })
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  },
}))

// Computed selector for canvas view state
export const useCanvasView = (): CanvasViewState => {
  const view = useMapStore(state => state.view)
  const viewportSize = useMapStore(state => state.viewportSize)

  return mapToCanvasView(
    view,
    anchorMercator,
    DEFAULT_CONFIG.baseMapZoom,
    viewportSize,
  )
}
