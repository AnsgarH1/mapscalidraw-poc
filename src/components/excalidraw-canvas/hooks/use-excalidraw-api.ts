import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types/types'

import { useCallback, useRef, useState } from 'react'

/**
 * Hook to manage Excalidraw API reference
 * Provides a stable ref and setter function
 */
export const useExcalidrawApi = () => {
  const [excalidrawApi, setExcalidrawApiState] = useState<ExcalidrawImperativeAPI>()
  const excalidrawApiRef = useRef<ExcalidrawImperativeAPI | undefined>(undefined)

  // Keep ref in sync with state
  excalidrawApiRef.current = excalidrawApi

  const setExcalidrawApi = useCallback((api: ExcalidrawImperativeAPI) => {
    setExcalidrawApiState(api)
  }, [])

  return {
    excalidrawApi,
    excalidrawApiRef,
    setExcalidrawApi,
  }
}
