/**
 * ExcalidrawCanvas component - Drawing canvas that syncs with map.
 *
 * In this approach, the canvas viewport is controlled by the map.
 * The canvas is for drawing only - navigation happens on the map.
 */

import type { ExcalidrawElement } from '@excalidraw/excalidraw/types/element/types'
import type {
  AppState,
  BinaryFiles,
  ExcalidrawImperativeAPI,
  ExcalidrawInitialDataState,
  UIOptions,
} from '@excalidraw/excalidraw/types/types'

import { Excalidraw, MainMenu, WelcomeScreen } from '@excalidraw/excalidraw'
import { HelpCircle, Locate, LocateFixed, Moon, Move, Sun, ZoomIn } from 'lucide-react'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type { Theme } from '../hooks/use-theme'
import type { CanvasViewState } from '../types'

const STORAGE_KEY = 'mapscalidraw-elements'
const STORAGE_KEY_FILES = 'mapscalidraw-files'

// Base stroke width at zoom level 1.0
// Adjusted stroke width = BASE_STROKE_WIDTH / zoom
const BASE_STROKE_WIDTH = 1
// Minimum stroke width to prevent lines from becoming invisible
// At zoom 16x, this gives 0.03 * 16 = 0.48 pixels on screen
const MIN_STROKE_WIDTH = 0.03
// Base font size at zoom level 1.0
const BASE_FONT_SIZE = 12
// Minimum font size - at zoom 16x, this gives 1 * 16 = 16 pixels on screen
const MIN_FONT_SIZE = 1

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

/** UI options - customize Excalidraw UI */
const UI_OPTIONS: Partial<UIOptions> = {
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

/** Calculate bounding box of elements in canvas coordinates */
const getElementsBoundingBox = (elements: readonly ExcalidrawElement[]): {
  centerX: number
  centerY: number
  width: number
  height: number
} | null => {
  const nonDeletedElements = elements.filter(el => !el.isDeleted)
  if (nonDeletedElements.length === 0)
    return null

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (const el of nonDeletedElements) {
    minX = Math.min(minX, el.x)
    minY = Math.min(minY, el.y)
    maxX = Math.max(maxX, el.x + el.width)
    maxY = Math.max(maxY, el.y + el.height)
  }

  return {
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
    width: maxX - minX,
    height: maxY - minY,
  }
}

export interface ExcalidrawCanvasProps {
  /** Target viewport state (controlled by map) */
  viewState: CanvasViewState
  /** Current theme */
  theme: Theme
  /** Callback to toggle theme */
  onToggleTheme?: () => void
  /** Callback to locate user */
  onLocateUser?: () => void
  /** Whether currently locating */
  isLocating?: boolean
  /** Callback to scroll to content - receives canvas center coordinates */
  onScrollToContent?: (canvasCenterX: number, canvasCenterY: number) => void
  /** Callback when user changes viewport via hand tool (deltaX, deltaY in canvas coords) */
  onViewportChangeByUser?: (deltaX: number, deltaY: number) => void
  /** Callback when active tool changes */
  onToolChange?: (toolType: string) => void
}

/**
 * ExcalidrawCanvas renders the drawing layer with transparent background.
 * Its viewport is controlled externally (by the map).
 */
const ExcalidrawCanvasComponent = ({
  viewState,
  theme,
  onToggleTheme,
  onLocateUser,
  isLocating,
  onScrollToContent,
  onViewportChangeByUser,
  onToolChange,
}: ExcalidrawCanvasProps) => {
  const [excalidrawApi, setExcalidrawApi] = useState<ExcalidrawImperativeAPI>()
  const excalidrawApiRef = useRef<ExcalidrawImperativeAPI | undefined>(undefined)
  const lastViewStateRef = useRef<CanvasViewState | null>(null) // Start null to force initial sync
  const lastToolRef = useRef<string>('selection')
  const isUpdatingFromPropsRef = useRef(false) // Prevent feedback loop
  const updateFromPropsTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const containerRef = useRef<HTMLDivElement>(null)
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [showHelp, setShowHelp] = useState(false)

  // Keep ref in sync with state
  useEffect(() => {
    excalidrawApiRef.current = excalidrawApi
  }, [excalidrawApi])

  // Load initial data from local storage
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

  // Update Excalidraw viewport when viewState prop changes
  useEffect(() => {
    if (!excalidrawApi)
      return

    // Check if view actually changed (skip check on first sync when lastViewStateRef is null)
    const last = lastViewStateRef.current
    if (
      last !== null
      && last.scrollX === viewState.scrollX
      && last.scrollY === viewState.scrollY
      && last.zoom === viewState.zoom
    ) {
      return
    }

    lastViewStateRef.current = viewState

    // Set flag to prevent handleChange from treating this as user input
    isUpdatingFromPropsRef.current = true

    // Calculate zoom-adjusted stroke width and font size
    // This keeps the visual size consistent regardless of zoom level
    const adjustedStrokeWidth = Math.max(MIN_STROKE_WIDTH, BASE_STROKE_WIDTH / viewState.zoom)
    const adjustedFontSize = Math.max(MIN_FONT_SIZE, Math.round(BASE_FONT_SIZE / viewState.zoom))

    // Update Excalidraw's viewport and drawing settings
    excalidrawApi.updateScene({
      appState: {
        scrollX: viewState.scrollX,
        scrollY: viewState.scrollY,
        zoom: { value: viewState.zoom as AppState['zoom']['value'] },
        scrolledOutside: false, // Hide default scroll-to-content button
        currentItemStrokeWidth: adjustedStrokeWidth,
        currentItemFontSize: adjustedFontSize,
      },
    })

    // Clear flag after a short delay to allow Excalidraw to process the update
    if (updateFromPropsTimeoutRef.current) {
      clearTimeout(updateFromPropsTimeoutRef.current)
    }
    updateFromPropsTimeoutRef.current = setTimeout(() => {
      isUpdatingFromPropsRef.current = false
    }, 50)

    // Cleanup: clear timeout if component unmounts or dependencies change
    return () => {
      if (updateFromPropsTimeoutRef.current) {
        clearTimeout(updateFromPropsTimeoutRef.current)
      }
    }
  }, [excalidrawApi, viewState])

  // Handle changes from Excalidraw - save to local storage and lock viewport
  // Using stable callback that reads from refs to avoid resubscribing
  const handleChange = useCallback(
    (elements: readonly ExcalidrawElement[], appState: AppState, files: BinaryFiles) => {
      // Debounce saving to local storage (300ms delay)
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
      saveTimeoutRef.current = setTimeout(() => {
        saveElements(elements)
        if (files && Object.keys(files).length > 0) {
          saveFiles(files)
        }
      }, 300)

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

      // Check if Excalidraw changed the viewport (not us)
      const deltaX = appState.scrollX - target.scrollX
      const deltaY = appState.scrollY - target.scrollY
      const zoomChanged = Math.abs(appState.zoom.value - target.zoom) > 0.001
      const viewportChanged = Math.abs(deltaX) > 0.1 || Math.abs(deltaY) > 0.1 || zoomChanged

      // If hand tool caused viewport change, propagate to map instead of reverting
      // But skip if we're currently updating from props (prevents infinite loop)
      if (viewportChanged && currentTool === 'hand' && !zoomChanged && !isUpdatingFromPropsRef.current) {
        onViewportChangeByUser?.(deltaX, deltaY)
        return
      }

      // Always hide the default "scroll back to content" button since we have our own
      // and revert viewport if changed (unless it was from hand tool, handled above)
      if (viewportChanged || appState.scrolledOutside) {
        api.updateScene({
          appState: {
            scrollX: target.scrollX,
            scrollY: target.scrollY,
            zoom: { value: target.zoom as AppState['zoom']['value'] },
            scrolledOutside: false, // Hide default scroll-to-content button
          },
        })
      }
    },
    [onToolChange, onViewportChangeByUser], // Dependencies for callbacks
  )

  // Register the onChange handler when API is available
  useEffect(() => {
    if (!excalidrawApi)
      return

    // Subscribe to changes and store unsubscribe function
    const unsubscribe = excalidrawApi.onChange(handleChange)

    // Cleanup: unsubscribe when component unmounts or dependencies change
    return () => {
      unsubscribe()
      // Clear any pending save timeout
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [excalidrawApi, handleChange])

  const handleExcalidrawAPI = useCallback((api: ExcalidrawImperativeAPI) => {
    setExcalidrawApi(api)
  }, [])

  // Handle scroll to content - calculate bounding box and call parent callback
  const handleScrollToContent = useCallback(() => {
    if (!excalidrawApi || !onScrollToContent)
      return

    const elements = excalidrawApi.getSceneElements()
    const boundingBox = getElementsBoundingBox(elements)

    if (boundingBox) {
      onScrollToContent(boundingBox.centerX, boundingBox.centerY)
    }
  }, [excalidrawApi, onScrollToContent])

  // Render help tooltip in top right
  const renderTopRightUI = useCallback(() => {
    const isDark = theme === 'dark'
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowHelp(prev => !prev)}
          className={`flex items-center justify-center w-9 h-9 rounded-lg border shadow-sm transition-colors ${
            isDark
              ? 'bg-secondary border-border hover:bg-muted'
              : 'bg-white border-gray-200 hover:bg-gray-50'
          }`}
          title="Navigation help"
        >
          <HelpCircle className={`w-5 h-5 ${isDark ? 'text-foreground' : 'text-gray-600'}`} />
        </button>
        {showHelp && (
          <div className={`absolute top-12 right-0 rounded-lg shadow-lg border p-4 w-72 z-50 ${
            isDark
              ? 'bg-card border-border'
              : 'bg-white border-gray-200'
          }`}
          >
            <h3 className={`font-semibold mb-3 ${isDark ? 'text-foreground' : 'text-gray-900'}`}>Navigation</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded flex items-center justify-center ${
                  isDark ? 'bg-muted' : 'bg-gray-100'
                }`}
                >
                  <Move className={`w-4 h-4 ${isDark ? 'text-foreground' : 'text-gray-600'}`} />
                </div>
                <div className="text-sm">
                  <p className={`font-medium ${isDark ? 'text-foreground' : 'text-gray-900'}`}>Pan</p>
                  <p className={isDark ? 'text-muted-foreground' : 'text-gray-500'}>Middle mouse · Hand tool + drag · Touchpad two-finger</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded flex items-center justify-center ${
                  isDark ? 'bg-muted' : 'bg-gray-100'
                }`}
                >
                  <ZoomIn className={`w-4 h-4 ${isDark ? 'text-foreground' : 'text-gray-600'}`} />
                </div>
                <div className="text-sm">
                  <p className={`font-medium ${isDark ? 'text-foreground' : 'text-gray-900'}`}>Zoom</p>
                  <p className={isDark ? 'text-muted-foreground' : 'text-gray-500'}>Ctrl + scroll · Touchpad pinch</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }, [showHelp, theme])

  return (
    <div ref={containerRef} className="w-full h-full">
      <Excalidraw
        initialData={initialData}
        UIOptions={UI_OPTIONS}
        zenModeEnabled={false}
        excalidrawAPI={handleExcalidrawAPI}
        handleKeyboardGlobally={false}
        renderTopRightUI={renderTopRightUI}
        theme={theme}
      >
        {/* Custom Main Menu */}
        <MainMenu>
          <MainMenu.DefaultItems.ClearCanvas />
          <MainMenu.DefaultItems.Export />
          <MainMenu.DefaultItems.SaveAsImage />
          <MainMenu.Separator />
          <MainMenu.DefaultItems.ChangeCanvasBackground />
          <MainMenu.Item
            icon={theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            onSelect={() => onToggleTheme?.()}
          >
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </MainMenu.Item>
          <MainMenu.Separator />
          <MainMenu.Item
            icon={<Locate className="w-4 h-4" />}
            onSelect={handleScrollToContent}
          >
            Scroll to drawings
          </MainMenu.Item>
          <MainMenu.Item
            icon={<LocateFixed className="w-4 h-4" />}
            onSelect={() => onLocateUser?.()}
          >
            {isLocating ? 'Locating...' : 'Go to my location'}
          </MainMenu.Item>
          <MainMenu.Separator />
          <MainMenu.DefaultItems.Help />
        </MainMenu>

        {/* Custom Welcome Screen */}
        <WelcomeScreen>
          <WelcomeScreen.Center>
            <WelcomeScreen.Center.Logo>
              <div className="text-2xl font-bold text-foreground">Mapscalidraw</div>
            </WelcomeScreen.Center.Logo>
            <WelcomeScreen.Center.Heading>
              Draw on the map
            </WelcomeScreen.Center.Heading>
            <WelcomeScreen.Center.Menu>
              <WelcomeScreen.Center.MenuItemHelp />
            </WelcomeScreen.Center.Menu>
          </WelcomeScreen.Center>
        </WelcomeScreen>
      </Excalidraw>
    </div>
  )
}

export const ExcalidrawCanvas = memo(ExcalidrawCanvasComponent)
