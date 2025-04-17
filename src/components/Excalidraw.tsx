import type {
  ExcalidrawImperativeAPI,
  ExcalidrawInitialDataState,
  UIOptions,
} from '@excalidraw/excalidraw/types/types'

import { Excalidraw } from '@excalidraw/excalidraw'
import { useEffect, useState, useCallback, useMemo, useRef } from 'react'

const initialExcalidrawState: ExcalidrawInitialDataState = {
  appState: {
    viewBackgroundColor: '#ffffff00',
  },
}

const excalidrawUIOptions: Partial<UIOptions> = {
  canvasActions: {
    changeViewBackgroundColor: false,
    toggleTheme: false,
  },
}

interface ExcalidrawWrapperProps {
  onCanvasChange: (arg0: { x: number, y: number, zoom: number }) => void
}

function ExcalidrawWrapper({ onCanvasChange }: ExcalidrawWrapperProps) {
  const [excalidrawApi, setExcalidrawApi] = useState<ExcalidrawImperativeAPI>()
  const lastState = useRef<{ x: number; y: number; zoom: number }>({ x: 0, y: 0, zoom: 1 })

  const handleChange = useCallback((_: any, appState: any) => {
    const newState = {
      x: appState.scrollX,
      y: appState.scrollY,
      zoom: appState.zoom.value,
    }

    if (
      lastState.current.x !== newState.x ||
      lastState.current.y !== newState.y ||
      lastState.current.zoom !== newState.zoom
    ) {
      lastState.current = newState
      onCanvasChange(newState)
    }
  }, [onCanvasChange])

  useEffect(() => {
    if (!excalidrawApi) {
      return
    }
    excalidrawApi.onChange(handleChange)
  }, [excalidrawApi, handleChange])

  const handleExcalidrawAPI = useCallback((api: ExcalidrawImperativeAPI) => {
    setExcalidrawApi(api)
  }, [])

  const excalidrawProps = useMemo(() => ({
    initialData: initialExcalidrawState,
    UIOptions: excalidrawUIOptions,
    zenModeEnabled: true,
    excalidrawAPI: handleExcalidrawAPI,
  }), [handleExcalidrawAPI])

  return <Excalidraw {...excalidrawProps} />
}

export default ExcalidrawWrapper
