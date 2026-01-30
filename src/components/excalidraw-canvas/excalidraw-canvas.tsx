/**
 * ExcalidrawCanvas component - Drawing canvas that syncs with map.
 *
 * In this approach, the canvas viewport is controlled by the map.
 * The canvas is for drawing only - navigation happens on the map.
 */

import { Excalidraw, MainMenu, WelcomeScreen } from '@excalidraw/excalidraw'
import { useNavigate } from '@tanstack/react-router'
import { Locate, LocateFixed, Moon, Settings2, Sun } from 'lucide-react'
import { memo, useCallback, useRef } from 'react'

import { useTheme } from '@/hooks/use-theme'
import { useCanvasView, useMapStore } from '@/stores'

import { HelpTooltip } from './help-tooltip'
import { useExcalidrawApi, useExcalidrawEvents, useExcalidrawPersistence, useExcalidrawViewportSync } from './hooks'
import { getElementsBoundingBox, UI_OPTIONS } from './utils'

export interface ExcalidrawCanvasProps {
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
  onViewportChangeByUser,
  onToolChange,
}: ExcalidrawCanvasProps) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  // Get state from stores
  const { theme, toggleTheme } = useTheme()
  const mapStore = useMapStore()
  const canvasView = useCanvasView()

  // Use extracted hooks
  const { excalidrawApi, excalidrawApiRef, setExcalidrawApi } = useExcalidrawApi()
  const { initialData } = useExcalidrawPersistence()
  const { lastViewStateRef, isUpdatingFromPropsRef } = useExcalidrawViewportSync(
    excalidrawApi,
    canvasView,
  )

  // Setup event handlers
  useExcalidrawEvents({
    excalidrawApi,
    excalidrawApiRef,
    lastViewStateRef,
    isUpdatingFromPropsRef,
    onToolChange,
    onViewportChangeByUser,
  })

  // Handle scroll to content
  const handleScrollToContent = useCallback(() => {
    if (!excalidrawApi)
      return

    const elements = excalidrawApi.getSceneElements()
    const boundingBox = getElementsBoundingBox(elements)

    if (boundingBox) {
      mapStore.scrollToCanvasPoint(boundingBox.centerX, boundingBox.centerY)
    }
  }, [excalidrawApi, mapStore])

  // Render help tooltip in top right
  const renderTopRightUI = useCallback(() => {
    return <HelpTooltip theme={theme} />
  }, [theme])

  return (
    <div ref={containerRef} className="w-full h-full">
      <Excalidraw
        initialData={initialData}
        UIOptions={UI_OPTIONS}
        zenModeEnabled={false}
        excalidrawAPI={setExcalidrawApi}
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
            onSelect={() => toggleTheme()}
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
            onSelect={() => mapStore.locateUser()}
          >
            {mapStore.isLocating ? 'Locating...' : 'Go to my location'}
          </MainMenu.Item>
          <MainMenu.Separator />
          <MainMenu.Item
            icon={<Settings2 className="w-4 h-4" />}
            onSelect={() => navigate({ to: '/settings' })}
          >
            Settings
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
