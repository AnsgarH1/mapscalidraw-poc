import type { AppState, ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types/types'

import { useEffect, useRef } from 'react'

import type { CanvasViewState } from '@/types'

import { calculateAdjustedFontSize, calculateAdjustedStrokeWidth } from '../utils'

/**
 * Hook to sync Excalidraw viewport with map-driven canvas view
 * @param excalidrawApi - Excalidraw API instance
 * @param canvasView - Canvas view state from map store
 */
export const useExcalidrawViewportSync = (
  excalidrawApi: ExcalidrawImperativeAPI | undefined,
  canvasView: CanvasViewState,
) => {
  const lastViewStateRef = useRef<CanvasViewState | null>(null)
  const isUpdatingFromPropsRef = useRef(false)
  const updateFromPropsTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    if (!excalidrawApi)
      return

    // Check if view actually changed
    const last = lastViewStateRef.current
    if (
      last !== null
      && last.scrollX === canvasView.scrollX
      && last.scrollY === canvasView.scrollY
      && last.zoom === canvasView.zoom
    ) {
      return
    }

    lastViewStateRef.current = canvasView

    // Set flag to prevent event handlers from treating this as user input
    isUpdatingFromPropsRef.current = true

    // Calculate zoom-adjusted stroke width and font size
    const adjustedStrokeWidth = calculateAdjustedStrokeWidth(canvasView.zoom)
    const adjustedFontSize = calculateAdjustedFontSize(canvasView.zoom)

    // Update Excalidraw's viewport and drawing settings
    excalidrawApi.updateScene({
      appState: {
        scrollX: canvasView.scrollX,
        scrollY: canvasView.scrollY,
        zoom: { value: canvasView.zoom as AppState['zoom']['value'] },
        scrolledOutside: false,
        currentItemStrokeWidth: adjustedStrokeWidth,
        currentItemFontSize: adjustedFontSize,
      },
    })

    // Clear flag after a short delay
    if (updateFromPropsTimeoutRef.current) {
      clearTimeout(updateFromPropsTimeoutRef.current)
    }
    updateFromPropsTimeoutRef.current = setTimeout(() => {
      isUpdatingFromPropsRef.current = false
    }, 50)

    return () => {
      if (updateFromPropsTimeoutRef.current) {
        clearTimeout(updateFromPropsTimeoutRef.current)
      }
    }
  }, [excalidrawApi, canvasView])

  return {
    lastViewStateRef,
    isUpdatingFromPropsRef,
  }
}
