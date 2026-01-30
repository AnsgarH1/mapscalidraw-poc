import type { ExcalidrawElement } from '@excalidraw/excalidraw/types/element/types'
import type { BinaryFiles } from '@excalidraw/excalidraw/types/types'

import { useCallback, useMemo, useRef } from 'react'

import { loadSavedElements, loadSavedFiles, saveElements, saveFiles } from '../utils'

/**
 * Hook to handle Excalidraw persistence to localStorage
 * @returns Initial data for Excalidraw and a save handler
 */
export const useExcalidrawPersistence = () => {
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // Load initial data from local storage
  const initialData = useMemo(() => {
    const savedElements = loadSavedElements()
    const savedFiles = loadSavedFiles()
    return {
      elements: savedElements || [],
      files: savedFiles || undefined,
      appState: {
        viewBackgroundColor: '#ffffff00',
        scrolledOutside: false,
      },
    }
  }, [])

  /**
   * Debounced save handler
   * Saves elements and files to localStorage after a delay
   */
  const handleSave = useCallback(
    (elements: readonly ExcalidrawElement[], files: BinaryFiles) => {
      // Debounce saving to local storage
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
      saveTimeoutRef.current = setTimeout(() => {
        saveElements(elements)
        if (files && Object.keys(files).length > 0) {
          saveFiles(files)
        }
      }, 300)
    },
    [],
  )

  /**
   * Cleanup function to clear pending saves
   */
  const cleanupSaveTimeout = useCallback(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }
  }, [])

  return {
    initialData,
    handleSave,
    cleanupSaveTimeout,
  }
}
