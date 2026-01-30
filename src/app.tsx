/**
 * App - Main application component.
 *
 * Navigation model:
 * - Middle mouse button (scroll wheel drag): Pan the map
 * - Hand tool + drag: Pan the map
 * - Touchpad two-finger drag: Pan the map
 * - Ctrl + scroll wheel: Zoom the map
 * - Touchpad pinch: Zoom the map
 * - All other interactions: Draw on Excalidraw canvas
 * - Drawings stay fixed in geographic space
 */

import { useCallback, useEffect, useRef, useState } from 'react'

import type { CanvasViewState, MapViewState } from './types'

import { ExcalidrawCanvas } from './components/excalidraw-canvas'
import { MapView } from './components/map-view'
import { useTheme } from './hooks/use-theme'
import { DEFAULT_CONFIG, MAP_STYLES, TILE_SIZE } from './lib/constants'
import { lngLatToMercator, mapToCanvasView, mercatorToLngLat } from './lib/coordinates'

// Pixels per zoom level for scroll wheel zoom
const ZOOM_SENSITIVITY = 0.01
// Pan speed multiplier for mouse drag (lower = slower panning)
const PAN_SPEED = 0.5
// Pan speed multiplier for touchpad (higher = more responsive)
const TOUCHPAD_PAN_SPEED = 0.8

const App = () => {
  // Theme management
  const { theme, toggleTheme } = useTheme()

  // Map is source of truth
  const [mapView, setMapView] = useState<MapViewState>({
    lng: DEFAULT_CONFIG.initialCenter.lng,
    lat: DEFAULT_CONFIG.initialCenter.lat,
    zoom: DEFAULT_CONFIG.baseMapZoom,
  })

  // Track middle mouse panning state
  const isPanningRef = useRef(false)
  const lastMousePosRef = useRef({ x: 0, y: 0 })

  // Track hand tool panning state
  const isHandPanningRef = useRef(false)
  const [activeTool, setActiveTool] = useState('selection')

  // Keep a ref to current mapView for use in event handlers
  const mapViewRef = useRef(mapView)
  mapViewRef.current = mapView

  // Track viewport size
  const [viewportSize, setViewportSize] = useState({ width: window.innerWidth, height: window.innerHeight })

  // Geolocation state
  const [isLocating, setIsLocating] = useState(false)
  const hasAutoLocatedRef = useRef(false)

  // Get map style based on current theme
  const mapStyle = theme === 'dark' ? MAP_STYLES.dark.style : MAP_STYLES.light.style

  // Auto-jump to user location on first load (prompts for permission if needed)
  useEffect(() => {
    if (!navigator.geolocation)
      return

    // Check ref inside timeout to handle React strict mode double-mount
    const timeoutId = setTimeout(() => {
      if (hasAutoLocatedRef.current)
        return
      hasAutoLocatedRef.current = true

      setIsLocating(true)
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setMapView(prev => ({
            ...prev,
            lng: position.coords.longitude,
            lat: position.coords.latitude,
          }))
          setIsLocating(false)
        },
        (error) => {
          console.error('Auto-locate error:', error)
          setIsLocating(false)
        },
        { enableHighAccuracy: true, timeout: 10000 },
      )
    }, 100) // Small delay to let the app stabilize

    return () => clearTimeout(timeoutId)
  }, [])

  // Jump to user's current location
  const handleLocateMe = useCallback(() => {
    if (!navigator.geolocation) {
      console.error('Geolocation is not supported by this browser')
      return
    }

    hasAutoLocatedRef.current = true
    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setMapView(prev => ({
          ...prev,
          lng: position.coords.longitude,
          lat: position.coords.latitude,
        }))
        setIsLocating(false)
      },
      (error) => {
        console.error('Geolocation error:', error.message)
        setIsLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }, [])

  // Handle middle mouse button and hand tool for panning
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      // Middle mouse button (button 1)
      if (e.button === 1) {
        e.preventDefault()
        e.stopPropagation()
        isPanningRef.current = true
        lastMousePosRef.current = { x: e.clientX, y: e.clientY }
      }
      // Left mouse button (button 0) when hand tool is active
      else if (e.button === 0 && activeTool === 'hand') {
        e.preventDefault()
        e.stopPropagation()
        isHandPanningRef.current = true
        lastMousePosRef.current = { x: e.clientX, y: e.clientY }
      }
    }

    const handlePointerMove = (e: PointerEvent) => {
      if (!isPanningRef.current && !isHandPanningRef.current)
        return

      const deltaX = e.clientX - lastMousePosRef.current.x
      const deltaY = e.clientY - lastMousePosRef.current.y
      lastMousePosRef.current = { x: e.clientX, y: e.clientY }

      // Skip tiny movements
      if (Math.abs(deltaX) < 1 && Math.abs(deltaY) < 1)
        return

      // Use ref to get current zoom level
      const currentZoom = mapViewRef.current.zoom

      // Convert pixel delta to mercator delta
      // World size in pixels at current zoom level
      const worldSize = TILE_SIZE * 2 ** currentZoom

      // Use appropriate pan speed based on panning type
      const speed = isHandPanningRef.current ? PAN_SPEED : PAN_SPEED

      // Pixel movement as fraction of world (scaled by speed)
      const mercatorDeltaX = (deltaX / worldSize) * speed
      const mercatorDeltaY = (deltaY / worldSize) * speed

      setMapView((prev) => {
        // Get current position in mercator
        const currentMercator = lngLatToMercator({ lng: prev.lng, lat: prev.lat })

        // Apply delta (negative because dragging right should move map left)
        const newMercator = {
          x: currentMercator.x - mercatorDeltaX,
          y: currentMercator.y - mercatorDeltaY,
        }

        // Convert back to lng/lat
        const newLngLat = mercatorToLngLat(newMercator)

        return {
          ...prev,
          lng: newLngLat.lng,
          lat: newLngLat.lat,
        }
      })
    }

    const handlePointerUp = (e: PointerEvent) => {
      if (e.button === 1) {
        isPanningRef.current = false
      }
      else if (e.button === 0) {
        isHandPanningRef.current = false
      }
    }

    // Also handle pointer leaving the window
    const handlePointerLeave = () => {
      isPanningRef.current = false
      isHandPanningRef.current = false
    }

    // Use capture phase on document to intercept before anything else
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
  }, [activeTool]) // Re-subscribe when activeTool changes

  // Handle Ctrl+scroll for zooming and touchpad pan (two-finger drag)
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        // Zoom with Ctrl+scroll
        e.preventDefault()

        // Zoom in/out based on scroll direction
        const zoomDelta = -e.deltaY * ZOOM_SENSITIVITY

        setMapView(prev => ({
          ...prev,
          zoom: Math.max(1, Math.min(20, prev.zoom + zoomDelta)),
        }))
      }
      else if (e.deltaX !== 0 || e.deltaY !== 0) {
        // Touchpad two-finger drag (pan)
        // Only handle if not from an input element
        const target = e.target as HTMLElement
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
          return
        }

        e.preventDefault()

        const currentZoom = mapViewRef.current.zoom
        const worldSize = TILE_SIZE * 2 ** currentZoom

        // Convert wheel delta to mercator delta
        // Note: deltaY is negative when scrolling down (panning up on map)
        const mercatorDeltaX = (e.deltaX / worldSize) * TOUCHPAD_PAN_SPEED
        const mercatorDeltaY = (e.deltaY / worldSize) * TOUCHPAD_PAN_SPEED

        setMapView((prev) => {
          const currentMercator = lngLatToMercator({ lng: prev.lng, lat: prev.lat })

          const newMercator = {
            x: currentMercator.x + mercatorDeltaX,
            y: currentMercator.y + mercatorDeltaY,
          }

          const newLngLat = mercatorToLngLat(newMercator)

          return {
            ...prev,
            lng: newLngLat.lng,
            lat: newLngLat.lat,
          }
        })
      }
    }

    // Must use { passive: false } to allow preventDefault
    window.addEventListener('wheel', handleWheel, { passive: false })

    return () => {
      window.removeEventListener('wheel', handleWheel)
    }
  }, [])

  // Track viewport resize
  useEffect(() => {
    const handleResize = () => {
      setViewportSize({ width: window.innerWidth, height: window.innerHeight })
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Pre-calculate anchor point (moved up so it can be used in callbacks)
  const anchorMercator = lngLatToMercator(DEFAULT_CONFIG.initialCenter)

  // Scroll map to center on canvas drawings
  const handleScrollToContent = useCallback((canvasCenterX: number, canvasCenterY: number) => {
    // Convert canvas coordinates back to mercator coordinates
    // Formula: mercator = anchor + canvasPoint * panScale / worldSize
    const baseWorldSize = TILE_SIZE * 2 ** DEFAULT_CONFIG.baseMapZoom
    const panScale = 0.5

    const mercatorX = anchorMercator.x + canvasCenterX * panScale / baseWorldSize
    const mercatorY = anchorMercator.y + canvasCenterY * panScale / baseWorldSize

    // Convert to geographic coordinates
    const { lng, lat } = mercatorToLngLat({ x: mercatorX, y: mercatorY })

    // Update map view to center on the drawings
    setMapView(prev => ({
      ...prev,
      lng,
      lat,
    }))
  }, [anchorMercator])

  // Calculate canvas state from map state (with viewport size for proper centering)
  const canvasView: CanvasViewState = mapToCanvasView(
    mapView,
    anchorMercator,
    DEFAULT_CONFIG.baseMapZoom,
    viewportSize,
  )

  // Handle map movement (not used in this model, but kept for potential future use)
  const handleMapChange = useCallback((newMapView: MapViewState) => {
    setMapView(newMapView)
  }, [])

  // Handle tool change from Excalidraw
  const handleToolChange = useCallback((toolType: string) => {
    setActiveTool(toolType)
  }, [])

  // Handle viewport change from Excalidraw hand tool
  const handleViewportChangeByUser = useCallback((deltaX: number, deltaY: number) => {
    // Convert canvas delta to map movement
    // Canvas scrollX/scrollY delta needs to be converted to mercator delta
    const panScale = 0.5 // Matches the scale used in coordinates.ts
    const baseWorldSize = TILE_SIZE * 2 ** DEFAULT_CONFIG.baseMapZoom

    // Convert canvas coordinates back to mercator
    // Formula: mercatorDelta = canvasDelta * panScale / baseWorldSize
    const mercatorDeltaX = (deltaX * panScale) / baseWorldSize
    const mercatorDeltaY = (deltaY * panScale) / baseWorldSize

    setMapView((prev) => {
      const currentMercator = lngLatToMercator({ lng: prev.lng, lat: prev.lat })

      const newMercator = {
        x: currentMercator.x - mercatorDeltaX,
        y: currentMercator.y - mercatorDeltaY,
      }

      const newLngLat = mercatorToLngLat(newMercator)

      return {
        ...prev,
        lng: newLngLat.lng,
        lat: newLngLat.lat,
      }
    })
  }, [])

  return (
    <div className="w-screen h-screen relative">
      {/* Excalidraw overlay (z-20) - always receives pointer events for drawing */}
      <div className="absolute inset-0 z-20">
        <ExcalidrawCanvas
          viewState={canvasView}
          theme={theme}
          onToggleTheme={toggleTheme}
          onLocateUser={handleLocateMe}
          isLocating={isLocating}
          onScrollToContent={handleScrollToContent}
          onToolChange={handleToolChange}
          onViewportChangeByUser={handleViewportChangeByUser}
        />
      </div>

      {/* Map layer (z-10) - purely visual, no interaction */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        <MapView
          viewState={mapView}
          onViewChange={handleMapChange}
          mapStyle={mapStyle}
          interactive={false}
        />
      </div>
    </div>
  )
}

export default App
