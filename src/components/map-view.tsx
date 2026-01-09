/**
 * MapView component - Interactive map that drives the viewport.
 *
 * In this approach, the map is the source of truth for navigation.
 * User pans/zooms the map, and Excalidraw follows.
 */

import type { ViewStateChangeEvent } from '@vis.gl/react-maplibre'
import type { StyleSpecification } from 'maplibre-gl'

import { Map } from '@vis.gl/react-maplibre'
import { memo, useCallback, useMemo } from 'react'

import type { MapViewState } from '../types'

import { DEFAULT_CONFIG, MAP_STYLES } from '../lib/constants'

import 'maplibre-gl/dist/maplibre-gl.css'

export interface MapViewProps {
  /** Current map view state (lng, lat, zoom) */
  viewState: MapViewState
  /** Callback when map view changes (user interaction) */
  onViewChange: (viewState: MapViewState) => void
  /** Map tile style URL or style specification object */
  mapStyle?: string | StyleSpecification
  /** Whether map interactions are enabled */
  interactive?: boolean
}

/**
 * MapView renders a MapLibre map that can be interactively controlled.
 * When the user pans or zooms, it reports the new view state.
 */
const MapViewComponent = ({
  viewState,
  onViewChange,
  mapStyle = MAP_STYLES[DEFAULT_CONFIG.defaultMapStyle].style,
  interactive = true,
}: MapViewProps) => {
  const style = useMemo(() => ({
    width: '100%',
    height: '100%',
  }), [])

  // Handle map movement
  const handleMove = useCallback((evt: ViewStateChangeEvent) => {
    onViewChange({
      lng: evt.viewState.longitude,
      lat: evt.viewState.latitude,
      zoom: evt.viewState.zoom,
    })
  }, [onViewChange])

  return (
    <div className="w-full h-full">
      <Map
        longitude={viewState.lng}
        latitude={viewState.lat}
        zoom={viewState.zoom}
        onMove={handleMove}
        style={style}
        mapStyle={mapStyle}
        // Enable/disable interactions
        dragPan={interactive}
        dragRotate={false}
        scrollZoom={interactive}
        doubleClickZoom={interactive}
        touchZoomRotate={interactive}
        keyboard={interactive}
        // Disable rotation/pitch for 2D sync
        pitchWithRotate={false}
        touchPitch={false}
      />
    </div>
  )
}

export const MapView = memo(MapViewComponent)
