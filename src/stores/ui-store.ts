/**
 * UI store - Manages ephemeral UI state.
 *
 * This includes:
 * - Active drawing tool (selection, hand, etc.)
 * - Modal visibility states
 * - Loading states that aren't part of core data
 */

import { create } from 'zustand'

export type ToolType = 'selection' | 'hand' | string

interface UIState {
  // Tool state
  activeTool: ToolType

  // Modal states
  showHelp: boolean

  // Loading states
  isLoading: boolean
  loadingMessage: string | null
}

interface UIActions {
  // Tool actions
  setActiveTool: (tool: ToolType) => void

  // Modal actions
  setShowHelp: (show: boolean) => void
  toggleHelp: () => void

  // Loading actions
  setLoading: (isLoading: boolean, message?: string | null) => void
  clearLoading: () => void
}

export const useUIStore = create<UIState & UIActions>(set => ({
  // Initial state
  activeTool: 'selection',
  showHelp: false,
  isLoading: false,
  loadingMessage: null,

  // Actions
  setActiveTool: tool => set({ activeTool: tool }),

  setShowHelp: show => set({ showHelp: show }),

  toggleHelp: () => set(state => ({ showHelp: !state.showHelp })),

  setLoading: (isLoading, message = null) => set({
    isLoading,
    loadingMessage: message,
  }),

  clearLoading: () => set({
    isLoading: false,
    loadingMessage: null,
  }),
}))
