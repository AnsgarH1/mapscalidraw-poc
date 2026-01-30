import type { ExcalidrawElement } from '@excalidraw/excalidraw/types/element/types'
import type { BinaryFiles } from '@excalidraw/excalidraw/types/types'

import { STORAGE_KEY_ELEMENTS, STORAGE_KEY_FILES } from './storage-keys'

/**
 * Load saved elements from local storage
 * @returns Array of elements or null if not found/error
 */
export const loadSavedElements = (): ExcalidrawElement[] | null => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_ELEMENTS)
    if (saved) {
      return JSON.parse(saved)
    }
  }
  catch (e) {
    console.error('Failed to load saved elements:', e)
  }
  return null
}

/**
 * Load saved files from local storage
 * @returns BinaryFiles or null if not found/error
 */
export const loadSavedFiles = (): BinaryFiles | null => {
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

/**
 * Save elements to local storage
 * @param elements - Array of elements to save
 */
export const saveElements = (elements: readonly ExcalidrawElement[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY_ELEMENTS, JSON.stringify(elements))
  }
  catch (e) {
    console.error('Failed to save elements:', e)
  }
}

/**
 * Save files to local storage
 * @param files - BinaryFiles to save
 */
export const saveFiles = (files: BinaryFiles): void => {
  try {
    localStorage.setItem(STORAGE_KEY_FILES, JSON.stringify(files))
  }
  catch (e) {
    console.error('Failed to save files:', e)
  }
}
