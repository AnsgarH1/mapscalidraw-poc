/**
 * Hook for persisting Excalidraw elements and files to localStorage.
 * Handles loading on mount and debounced saving on changes.
 */

import type { ExcalidrawElement } from '@excalidraw/excalidraw/types/element/types'
import type { BinaryFiles, ExcalidrawInitialDataState } from '@excalidraw/excalidraw/types/types'

import { useCallback, useMemo, useRef } from 'react'

const STORAGE_KEY = 'mapscalidraw-elements'
const STORAGE_KEY_FILES = 'mapscalidraw-files'
const SAVE_DEBOUNCE_MS = 300

/** Load saved elements from local storage */
const loadSavedElements = (): ExcalidrawElement[] | null => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      return JSON.parse(saved)
    }
  }
  catch (e) {
    console.error('Failed to load saved elements:', e)
  }
  return null
}

/** Load saved files from local storage */
const loadSavedFiles = (): BinaryFiles | null => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_FILES)
    if (saved) {
      return JSON.parse(saved)
    }
  }
  catch (e) {
    console.error('Failed to load saved files:', e)
  }
  return null
}

/** Save elements to local storage */
const saveElements = (elements: readonly ExcalidrawElement[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(elements))
  }
  catch (e) {
    console.error('Failed to save elements:', e)
  }
}

/** Save files to local storage */
const saveFiles = (files: BinaryFiles) => {
  try {
    localStorage.setItem(STORAGE_KEY_FILES, JSON.stringify(files))
  }
  catch (e) {
    console.error('Failed to save files:', e)
  }
}

/**
 * Hook for managing Excalidraw persistence to localStorage.
 *
 * Returns initial data and a debounced save function.
 */
export const useExcalidrawPersistence = () => {
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // Load initial data from localStorage
  const initialData = useMemo<ExcalidrawInitialDataState>(() => {
    const savedElements = loadSavedElements()
    const savedFiles = loadSavedFiles()
    return {
      elements: savedElements || [],
      files: savedFiles || undefined,
      appState: {
        viewBackgroundColor: '#ffffff00', // Fully transparent
        scrolledOutside: false, // Hide default scroll-to-content button
      },
    }
  }, [])

  // Debounced save function
  const debouncedSave = useCallback((elements: readonly ExcalidrawElement[], files: BinaryFiles) => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }
    saveTimeoutRef.current = setTimeout(() => {
      saveElements(elements)
      if (files && Object.keys(files).length > 0) {
        saveFiles(files)
      }
    }, SAVE_DEBOUNCE_MS)
  }, [])

  // Cleanup timeout on unmount
  const cleanup = useCallback(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }
  }, [])

  return {
    initialData,
    debouncedSave,
    cleanup,
  }
}
