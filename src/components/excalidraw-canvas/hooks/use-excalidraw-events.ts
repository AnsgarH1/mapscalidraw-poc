import type { ExcalidrawElement } from '@excalidraw/excalidraw/types/element/types'
import type { AppState, BinaryFiles, ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types/types'

import { useCallback, useEffect, useRef } from 'react'

import type { CanvasViewState } from '@/types'

import { useExcalidrawPersistence } from './use-excalidraw-persistence'

interface UseExcalidrawEventsOptions {
  excalidrawApi: ExcalidrawImperativeAPI | undefined
  excalidrawApiRef: React.RefObject<ExcalidrawImperativeAPI | undefined>
  lastViewStateRef: React.RefObject<CanvasViewState | null>
  isUpdatingFromPropsRef: React.RefObject<boolean>
  onToolChange?: (toolType: string) => void
  onViewportChangeByUser?: (deltaX: number, deltaY: number) => void
}

/**
 * Hook to handle Excalidraw events (tool changes, viewport changes, saving)
 */
export const useExcalidrawEvents = ({
  excalidrawApi,
  excalidrawApiRef,
  lastViewStateRef,
  isUpdatingFromPropsRef,
  onToolChange,
  onViewportChangeByUser,
}: UseExcalidrawEventsOptions) => {
  const lastToolRef = useRef<string>('selection')
  const { handleSave, cleanupSaveTimeout } = useExcalidrawPersistence()

  // Handle changes from Excalidraw
  const handleChange = useCallback(
    (elements: readonly ExcalidrawElement[], appState: AppState, files: BinaryFiles) => {
      // Debounce saving to local storage
      handleSave(elements, files)

      const api = excalidrawApiRef.current
      if (!api)
        return

      // Track tool changes
      const currentTool = appState.activeTool.type
      if (currentTool !== lastToolRef.current) {
        lastToolRef.current = currentTool
        onToolChange?.(currentTool)
      }

      const target = lastViewStateRef.current
      if (!target)
        return

      // Check if Excalidraw changed the viewport
      const deltaX = appState.scrollX - target.scrollX
      const deltaY = appState.scrollY - target.scrollY
      const zoomChanged = Math.abs(appState.zoom.value - target.zoom) > 0.001
      const viewportChanged = Math.abs(deltaX) > 0.1 || Math.abs(deltaY) > 0.1 || zoomChanged

      // If hand tool caused viewport change, propagate to map
      if (viewportChanged && currentTool === 'hand' && !zoomChanged && !isUpdatingFromPropsRef.current) {
        onViewportChangeByUser?.(deltaX, deltaY)
        return
      }

      // Revert viewport if changed (unless from hand tool)
      if (viewportChanged || appState.scrolledOutside) {
        api.updateScene({
          appState: {
            scrollX: target.scrollX,
            scrollY: target.scrollY,
            zoom: { value: target.zoom as AppState['zoom']['value'] },
            scrolledOutside: false,
          },
        })
      }
    },
    [excalidrawApiRef, lastViewStateRef, isUpdatingFromPropsRef, onToolChange, onViewportChangeByUser, handleSave],
  )

  // Register the onChange handler
  useEffect(() => {
    if (!excalidrawApi)
      return

    const unsubscribe = excalidrawApi.onChange(handleChange)

    return () => {
      unsubscribe()
      cleanupSaveTimeout()
    }
  }, [excalidrawApi, handleChange, cleanupSaveTimeout])
}
