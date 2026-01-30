import type { UIOptions } from '@excalidraw/excalidraw/types/types'

/**
 * UI options - customize Excalidraw UI
 * Disables features we handle ourselves (theme toggle, persistence, etc.)
 */
export const UI_OPTIONS: Partial<UIOptions> = {
  canvasActions: {
    changeViewBackgroundColor: false,
    toggleTheme: false, // We provide our own theme toggle
    loadScene: false, // We handle persistence ourselves
    saveToActiveFile: false, // We auto-save to localStorage
  },
  tools: {
    image: true,
  },
}
