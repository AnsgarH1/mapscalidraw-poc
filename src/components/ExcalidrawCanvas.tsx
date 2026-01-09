/**
 * ExcalidrawCanvas component - Drawing canvas that syncs with map.
 *
 * In this approach, the canvas viewport is controlled by the map.
 * The canvas is for drawing only - navigation happens on the map.
 */

import type {
  AppState,
  ExcalidrawImperativeAPI,
  ExcalidrawInitialDataState,
  UIOptions,
} from '@excalidraw/excalidraw/types/types'
import type { CanvasViewState } from '../types'
import { Excalidraw } from '@excalidraw/excalidraw'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'

/** Initial Excalidraw state with transparent background */
const INITIAL_STATE: ExcalidrawInitialDataState = {
  appState: {
    viewBackgroundColor: '#ffffff00', // Fully transparent
  },
}

/** UI options - disable background color picker since we force transparent */
const UI_OPTIONS: Partial<UIOptions> = {
  canvasActions: {
    changeViewBackgroundColor: false,
    toggleTheme: false,
  },
}

export interface ExcalidrawCanvasProps {
  /** Target viewport state (controlled by map) */
  viewState: CanvasViewState
}

/**
 * ExcalidrawCanvas renders the drawing layer with transparent background.
 * Its viewport is controlled externally (by the map).
 */
function ExcalidrawCanvasComponent({ viewState }: ExcalidrawCanvasProps) {
  const [excalidrawApi, setExcalidrawApi] = useState<ExcalidrawImperativeAPI>()
  const lastViewStateRef = useRef<CanvasViewState | null>(null)  // Start null to force initial sync
  const containerRef = useRef<HTMLDivElement>(null)

  // Update Excalidraw viewport when viewState prop changes
  useEffect(() => {
    if (!excalidrawApi) return
    
    // Check if view actually changed (skip check on first sync when lastViewStateRef is null)
    const last = lastViewStateRef.current
    if (
      last !== null &&
      last.scrollX === viewState.scrollX &&
      last.scrollY === viewState.scrollY &&
      last.zoom === viewState.zoom
    ) {
      return
    }
    
    lastViewStateRef.current = viewState
    
    // Update Excalidraw's viewport
    excalidrawApi.updateScene({
      appState: {
        scrollX: viewState.scrollX,
        scrollY: viewState.scrollY,
        zoom: { value: viewState.zoom as AppState['zoom']['value'] },
      },
    })
  }, [excalidrawApi, viewState])

  // Force-revert any viewport changes Excalidraw makes on its own
  // This effectively locks the viewport to our controlled state
  const handleChange = useCallback(
    (_elements: any, appState: any) => {
      if (!excalidrawApi) return
      
      const target = lastViewStateRef.current
      if (!target) return
      
      // Check if Excalidraw changed the viewport (not us)
      const viewportChanged =
        Math.abs(appState.scrollX - target.scrollX) > 0.1 ||
        Math.abs(appState.scrollY - target.scrollY) > 0.1 ||
        Math.abs(appState.zoom.value - target.zoom) > 0.001

      if (viewportChanged) {
        // Revert to our controlled state
        excalidrawApi.updateScene({
          appState: {
            scrollX: target.scrollX,
            scrollY: target.scrollY,
            zoom: { value: target.zoom as AppState['zoom']['value'] },
          },
        })
      }
    },
    [excalidrawApi],
  )

  // Register the onChange handler when API is available
  useEffect(() => {
    if (excalidrawApi) {
      excalidrawApi.onChange(handleChange)
    }
  }, [excalidrawApi, handleChange])

  const handleExcalidrawAPI = useCallback((api: ExcalidrawImperativeAPI) => {
    setExcalidrawApi(api)
  }, [])

  const excalidrawProps = useMemo(
    () => ({
      initialData: INITIAL_STATE,
      UIOptions: UI_OPTIONS,
      zenModeEnabled: true,
      excalidrawAPI: handleExcalidrawAPI,
      // Disable Excalidraw's built-in keyboard shortcuts
      handleKeyboardGlobally: false,
    }),
    [handleExcalidrawAPI],
  )

  return (
    <div ref={containerRef} className="w-full h-full">
      <Excalidraw {...excalidrawProps} />
    </div>
  )
}

export const ExcalidrawCanvas = memo(ExcalidrawCanvasComponent)
