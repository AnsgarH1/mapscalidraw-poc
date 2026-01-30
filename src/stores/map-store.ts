/**
 * Map store - Manages map view state and coordinate transformations.
 *
 * This is the source of truth for the map-driven navigation model.
 * Canvas view is computed from map view.
 */

import type { StyleSpecification } from 'maplibre-gl'

import { create } from 'zustand'

import type { MapStyleId } from '@/lib/constants'
import type { CanvasViewState, MapViewState } from '@/types'

import { DEFAULT_CONFIG, MAP_STYLES, TILE_SIZE } from '@/lib/constants'
import { lngLatToMercator, mapToCanvasView, mercatorToLngLat } from '@/lib/coordinates'

// Pan speed multiplier for mouse drag
const PAN_SPEED = 0.5

// LocalStorage key for custom map styles
const CUSTOM_STYLES_STORAGE_KEY = 'mapscalidraw-custom-styles'

/** Custom map style definition */
export interface CustomMapStyle {
  id: string
  name: string
  url: string
  attribution: string
}

interface MapState {
  // Core state
  view: MapViewState
  viewportSize: { width: number, height: number }
  isLocating: boolean
  // Tile server state
  activeStyleId: string
  customStyles: CustomMapStyle[]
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

  // Tile server actions
  setActiveStyle: (styleId: string) => void
  addCustomStyle: (style: { name: string, url: string, attribution: string }) => void
  removeCustomStyle: (id: string) => void
  verifyTileUrl: (url: string) => Promise<{ success: boolean, error?: string }>
  syncStyleWithTheme: (theme: 'light' | 'dark') => void
}

// Load custom styles from localStorage
const loadCustomStyles = (): CustomMapStyle[] => {
  try {
    const stored = localStorage.getItem(CUSTOM_STYLES_STORAGE_KEY)
    if (stored) {
      return JSON.parse(stored) as CustomMapStyle[]
    }
  }
  catch (error) {
    console.error('Failed to load custom styles from localStorage:', error)
  }
  return []
}

// Save custom styles to localStorage
const saveCustomStyles = (styles: CustomMapStyle[]) => {
  try {
    localStorage.setItem(CUSTOM_STYLES_STORAGE_KEY, JSON.stringify(styles))
  }
  catch (error) {
    console.error('Failed to save custom styles to localStorage:', error)
  }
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
  activeStyleId: DEFAULT_CONFIG.defaultMapStyle,
  customStyles: loadCustomStyles(),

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

  // Tile server actions
  setActiveStyle: (styleId: string) => set({ activeStyleId: styleId }),

  addCustomStyle: (style) => {
    const newStyle: CustomMapStyle = {
      id: crypto.randomUUID(),
      name: style.name,
      url: style.url,
      attribution: style.attribution,
    }
    const { customStyles } = get()
    const updatedStyles = [...customStyles, newStyle]
    set({ customStyles: updatedStyles })
    saveCustomStyles(updatedStyles)
  },

  removeCustomStyle: (id: string) => {
    const { customStyles, activeStyleId } = get()
    const updatedStyles = customStyles.filter(s => s.id !== id)
    set({ customStyles: updatedStyles })
    // If the removed style was active, reset to default
    if (activeStyleId === id) {
      set({ activeStyleId: DEFAULT_CONFIG.defaultMapStyle })
    }
    saveCustomStyles(updatedStyles)
  },

  verifyTileUrl: async (url: string) => {
    // Replace tile template with test values (z=1, x=0, y=0 is a safe test tile)
    const testUrl = url.replace(/\{z\}/g, '1').replace(/\{x\}/g, '0').replace(/\{y\}/g, '0')

    try {
      // Create an AbortController for timeout
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 5000)

      // Attempt to fetch with no-cors mode to avoid CORS issues during verification
      await fetch(testUrl, {
        mode: 'no-cors',
        signal: controller.signal,
      })

      clearTimeout(timeoutId)
      return { success: true }
    }
    catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      return { success: false, error: errorMessage }
    }
  },

  syncStyleWithTheme: (theme: 'light' | 'dark') => {
    set({ activeStyleId: theme })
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

// Computed selector for active map style
export const useActiveMapStyle = (): string | StyleSpecification => {
  const activeStyleId = useMapStore(state => state.activeStyleId)
  const customStyles = useMapStore(state => state.customStyles)

  // Check custom styles first
  const customStyle = customStyles.find(s => s.id === activeStyleId)
  if (customStyle) {
    return customStyle.url
  }

  // Check built-in styles
  if (activeStyleId in MAP_STYLES) {
    return MAP_STYLES[activeStyleId as MapStyleId].style
  }

  // Fallback to default
  return MAP_STYLES[DEFAULT_CONFIG.defaultMapStyle].style
}
