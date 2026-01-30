/**
 * Home route - Main drawing app with map and Excalidraw.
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

import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useRef } from 'react'

import { ExcalidrawCanvas } from '@/components/excalidraw-canvas'
import { MapView } from '@/components/map-view'
import { useMapStore, useUIStore } from '@/stores'
import { useActiveMapStyle } from '@/stores/map-store'

// Pan speed multiplier for mouse drag
const PAN_SPEED = 0.5
// Pan speed multiplier for touchpad
const TOUCHPAD_PAN_SPEED = 0.8
// Pixels per zoom level for scroll wheel zoom
const ZOOM_SENSITIVITY = 0.01

const HomeComponent = () => {
  const mapStore = useMapStore()
  const uiStore = useUIStore()

  // Get active map style from store (includes custom styles)
  const mapStyle = useActiveMapStyle()

  // Track panning state
  const isPanningRef = useRef(false)
  const isHandPanningRef = useRef(false)
  const lastMousePosRef = useRef({ x: 0, y: 0 })

  // Track if auto-location has been attempted
  const hasAutoLocatedRef = useRef(false)

  // Auto-jump to user location on first load
  useEffect(() => {
    if (!navigator.geolocation)
      return

    const timeoutId = setTimeout(() => {
      if (hasAutoLocatedRef.current)
        return
      hasAutoLocatedRef.current = true

      navigator.geolocation.getCurrentPosition(
        (position) => {
          mapStore.setView({
            lng: position.coords.longitude,
            lat: position.coords.latitude,
            zoom: mapStore.view.zoom,
          })
        },
        (error) => {
          console.error('Auto-locate error:', error)
        },
        { enableHighAccuracy: true, timeout: 10000 },
      )
    }, 100)

    return () => clearTimeout(timeoutId)
  }, [mapStore])

  // Handle middle mouse button and hand tool for panning
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (e.button === 1) {
        e.preventDefault()
        e.stopPropagation()
        isPanningRef.current = true
        lastMousePosRef.current = { x: e.clientX, y: e.clientY }
      }
      else if (e.button === 0 && uiStore.activeTool === 'hand') {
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

      if (Math.abs(deltaX) < 1 && Math.abs(deltaY) < 1)
        return

      const speed = isHandPanningRef.current ? PAN_SPEED : PAN_SPEED
      mapStore.pan(deltaX, deltaY, speed)
    }

    const handlePointerUp = (e: PointerEvent) => {
      if (e.button === 1) {
        isPanningRef.current = false
      }
      else if (e.button === 0) {
        isHandPanningRef.current = false
      }
    }

    const handlePointerLeave = () => {
      isPanningRef.current = false
      isHandPanningRef.current = false
    }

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
  }, [mapStore, uiStore.activeTool])

  // Handle Ctrl+scroll for zooming and touchpad pan
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault()
        const zoomDelta = -e.deltaY * ZOOM_SENSITIVITY
        mapStore.zoom(zoomDelta)
      }
      else if (e.deltaX !== 0 || e.deltaY !== 0) {
        const target = e.target as HTMLElement
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
          return
        }

        e.preventDefault()

        // Pass raw delta to pan - the store handles the conversion
        // Note: deltaX/deltaY direction matches the desired map movement
        mapStore.pan(-e.deltaX, -e.deltaY, TOUCHPAD_PAN_SPEED)
      }
    }

    window.addEventListener('wheel', handleWheel, { passive: false })

    return () => {
      window.removeEventListener('wheel', handleWheel)
    }
  }, [mapStore])

  // Track viewport resize
  useEffect(() => {
    const handleResize = () => {
      mapStore.setViewportSize(window.innerWidth, window.innerHeight)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [mapStore])

  // Handle tool change from Excalidraw
  const handleToolChange = useCallback((toolType: string) => {
    uiStore.setActiveTool(toolType)
  }, [uiStore])

  // Handle viewport change from Excalidraw hand tool
  const handleViewportChangeByUser = useCallback((deltaX: number, deltaY: number) => {
    mapStore.panFromCanvas(deltaX, deltaY)
  }, [mapStore])

  return (
    <div className="w-screen h-screen relative">
      {/* Excalidraw overlay (z-20) - always receives pointer events for drawing */}
      <div className="absolute inset-0 z-20">
        <ExcalidrawCanvas
          onToolChange={handleToolChange}
          onViewportChangeByUser={handleViewportChangeByUser}
        />
      </div>

      {/* Map layer (z-10) - purely visual, no interaction */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        <MapView
          mapStyle={mapStyle}
          interactive={false}
        />
      </div>
    </div>
  )
}

export const Route = createFileRoute('/')({
  component: HomeComponent,
})
