/**
 * CalibrationCollector - Tool for collecting canvas/map data pairs.
 *
 * This component allows you to:
 * 1. See the current canvas state (scrollX, scrollY, zoom)
 * 2. Manually control the map to where it SHOULD be
 * 3. Record the pair as a calibration point
 * 4. Export all data for analysis
 */

import type { CanvasViewState, LngLat } from '../types'
import { memo, useCallback, useState } from 'react'

export interface CalibrationPoint {
  id: number
  canvas: CanvasViewState
  expectedMap: {
    lng: number
    lat: number
    zoom: number
  }
  timestamp: number
}

export interface CalibrationCollectorProps {
  /** Current canvas state from Excalidraw */
  canvasState: CanvasViewState
  /** Initial map center (anchor point) */
  anchorPoint: LngLat
  /** Base map zoom level */
  baseMapZoom: number
  /** Callback when map position should change (for manual control) */
  onMapChange: (lng: number, lat: number, zoom: number) => void
  /** Current map position */
  currentMapView: { lng: number; lat: number; zoom: number }
  /** Toggle calibration mode */
  isCalibrationMode: boolean
  onToggleCalibrationMode: () => void
}

function CalibrationCollectorComponent({
  canvasState,
  anchorPoint,
  baseMapZoom,
  onMapChange,
  currentMapView,
  isCalibrationMode,
  onToggleCalibrationMode,
}: CalibrationCollectorProps) {
  const [points, setPoints] = useState<CalibrationPoint[]>([])
  const [analysis, setAnalysis] = useState<string>('')

  // Record current state as a calibration point
  const recordPoint = useCallback(() => {
    const newPoint: CalibrationPoint = {
      id: Date.now(),
      canvas: { ...canvasState },
      expectedMap: { ...currentMapView },
      timestamp: Date.now(),
    }
    setPoints(prev => [...prev, newPoint])
  }, [canvasState, currentMapView])

  // Clear all points
  const clearPoints = useCallback(() => {
    setPoints([])
    setAnalysis('')
  }, [])

  // Analyze collected data
  const analyzeData = useCallback(() => {
    if (points.length < 2) {
      setAnalysis('Need at least 2 points to analyze')
      return
    }

    // Convert anchor to mercator for analysis
    const anchorMercatorX = (anchorPoint.lng + 180) / 360
    const latRad = (anchorPoint.lat * Math.PI) / 180
    const anchorMercatorY = (1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2

    const results: string[] = []
    results.push('=== CALIBRATION ANALYSIS ===')
    results.push(`Anchor: (${anchorPoint.lng}, ${anchorPoint.lat})`)
    results.push(`Anchor Mercator: (${anchorMercatorX.toFixed(6)}, ${anchorMercatorY.toFixed(6)})`)
    results.push(`Base Map Zoom: ${baseMapZoom}`)
    results.push('')
    results.push('=== DATA POINTS ===')

    // Analyze each point
    const analysisPoints = points.map((point, i) => {
      const { canvas, expectedMap } = point

      // Convert expected map position to mercator
      const mapMercatorX = (expectedMap.lng + 180) / 360
      const mapLatRad = (expectedMap.lat * Math.PI) / 180
      const mapMercatorY = (1 - Math.log(Math.tan(mapLatRad) + 1 / Math.cos(mapLatRad)) / Math.PI) / 2

      // Calculate offsets from anchor
      const mercatorOffsetX = mapMercatorX - anchorMercatorX
      const mercatorOffsetY = mapMercatorY - anchorMercatorY

      // Calculate what scale factor would be needed
      const worldSize = 256 * Math.pow(2, baseMapZoom)
      const expectedScaleX = canvas.scrollX !== 0 ? (mercatorOffsetX * worldSize) / -canvas.scrollX : 0
      const expectedScaleY = canvas.scrollY !== 0 ? (mercatorOffsetY * worldSize) / canvas.scrollY : 0

      // Zoom relationship
      const zoomDiff = expectedMap.zoom - baseMapZoom
      const expectedZoomFromCanvas = Math.log2(canvas.zoom)

      results.push(`Point ${i + 1}:`)
      results.push(`  Canvas: scrollX=${canvas.scrollX.toFixed(1)}, scrollY=${canvas.scrollY.toFixed(1)}, zoom=${canvas.zoom.toFixed(3)}`)
      results.push(`  Expected Map: lng=${expectedMap.lng.toFixed(6)}, lat=${expectedMap.lat.toFixed(6)}, zoom=${expectedMap.zoom.toFixed(2)}`)
      results.push(`  Mercator offset from anchor: (${mercatorOffsetX.toFixed(8)}, ${mercatorOffsetY.toFixed(8)})`)
      results.push(`  Implied panScaleX: ${expectedScaleX.toFixed(4)}`)
      results.push(`  Implied panScaleY: ${expectedScaleY.toFixed(4)}`)
      results.push(`  Zoom: mapZoomDiff=${zoomDiff.toFixed(2)}, log2(canvasZoom)=${expectedZoomFromCanvas.toFixed(3)}`)
      results.push('')

      return {
        canvas,
        expectedMap,
        mercatorOffsetX,
        mercatorOffsetY,
        expectedScaleX,
        expectedScaleY,
        zoomDiff,
        expectedZoomFromCanvas,
      }
    })

    // Calculate averages for scale factors (excluding zero scroll values)
    const validScalesX = analysisPoints.filter(p => Math.abs(p.canvas.scrollX) > 10).map(p => p.expectedScaleX)
    const validScalesY = analysisPoints.filter(p => Math.abs(p.canvas.scrollY) > 10).map(p => p.expectedScaleY)

    if (validScalesX.length > 0) {
      const avgScaleX = validScalesX.reduce((a, b) => a + b, 0) / validScalesX.length
      results.push(`Average panScaleX: ${avgScaleX.toFixed(4)}`)
    }
    if (validScalesY.length > 0) {
      const avgScaleY = validScalesY.reduce((a, b) => a + b, 0) / validScalesY.length
      results.push(`Average panScaleY: ${avgScaleY.toFixed(4)}`)
    }

    // Analyze zoom relationship
    const zoomPoints = analysisPoints.filter(p => p.canvas.zoom !== 1)
    if (zoomPoints.length > 0) {
      results.push('')
      results.push('=== ZOOM ANALYSIS ===')
      zoomPoints.forEach((p, i) => {
        const ratio = p.zoomDiff / p.expectedZoomFromCanvas
        results.push(`Point ${i + 1}: zoomScale ratio = ${ratio.toFixed(3)}`)
      })
    }

    // Export as JSON
    results.push('')
    results.push('=== RAW DATA (JSON) ===')
    results.push(JSON.stringify(points, null, 2))

    setAnalysis(results.join('\n'))
  }, [points, anchorPoint, baseMapZoom])

  // Manual map controls
  const adjustMap = useCallback((dLng: number, dLat: number, dZoom: number) => {
    onMapChange(
      currentMapView.lng + dLng,
      currentMapView.lat + dLat,
      currentMapView.zoom + dZoom
    )
  }, [currentMapView, onMapChange])

  return (
    <div className="absolute top-2 right-2 bg-white/95 p-3 rounded shadow-lg z-50 text-xs font-mono max-w-lg max-h-[90vh] overflow-y-auto">
      <div className="flex justify-between items-center mb-2">
        <h3 className="font-bold text-sm">Calibration Collector</h3>
        <button
          type="button"
          onClick={onToggleCalibrationMode}
          className={`px-2 py-1 rounded text-xs ${
            isCalibrationMode
              ? 'bg-green-500 text-white'
              : 'bg-gray-200 hover:bg-gray-300'
          }`}
        >
          {isCalibrationMode ? 'Calibration ON' : 'Calibration OFF'}
        </button>
      </div>

      {isCalibrationMode && (
        <>
          {/* Current States Side by Side */}
          <div className="mb-3 grid grid-cols-2 gap-2 p-2 bg-gray-50 rounded">
            <div>
              <p className="font-semibold text-gray-600">Canvas (input):</p>
              <p>scrollX: {canvasState.scrollX.toFixed(1)}</p>
              <p>scrollY: {canvasState.scrollY.toFixed(1)}</p>
              <p>zoom: {canvasState.zoom.toFixed(4)}</p>
              <p className="text-gray-500">size: {canvasState.width || '?'}x{canvasState.height || '?'}</p>
              {canvasState.width && canvasState.height && (
                <p className="text-blue-600">
                  center: ({(-canvasState.scrollX + canvasState.width/2).toFixed(0)}, 
                  {(-canvasState.scrollY + canvasState.height/2).toFixed(0)})
                </p>
              )}
            </div>
            <div>
              <p className="font-semibold text-gray-600">Map (adjust to match):</p>
              <p>lng: {currentMapView.lng.toFixed(6)}</p>
              <p>lat: {currentMapView.lat.toFixed(6)}</p>
              <p>zoom: {currentMapView.zoom.toFixed(2)}</p>
            </div>
          </div>

          {/* Map Controls */}
          <div className="mb-3 p-2 bg-blue-50 rounded">
            <p className="font-semibold text-gray-600 mb-2">Move map to correct position:</p>
            
            {/* Position controls */}
            <div className="grid grid-cols-3 gap-1 mb-2">
              <div></div>
              <button onClick={() => adjustMap(0, 0.001, 0)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded">↑ N</button>
              <div></div>
              <button onClick={() => adjustMap(-0.001, 0, 0)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded">← W</button>
              <button onClick={() => onMapChange(anchorPoint.lng, anchorPoint.lat, baseMapZoom)} className="bg-gray-300 hover:bg-gray-400 p-1 rounded text-[10px]">Reset</button>
              <button onClick={() => adjustMap(0.001, 0, 0)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded">E →</button>
              <div></div>
              <button onClick={() => adjustMap(0, -0.001, 0)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded">↓ S</button>
              <div></div>
            </div>

            {/* Fine controls */}
            <div className="flex gap-1 mb-2">
              <button onClick={() => adjustMap(-0.0001, 0, 0)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded flex-1 text-[10px]">W fine</button>
              <button onClick={() => adjustMap(0.0001, 0, 0)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded flex-1 text-[10px]">E fine</button>
              <button onClick={() => adjustMap(0, 0.0001, 0)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded flex-1 text-[10px]">N fine</button>
              <button onClick={() => adjustMap(0, -0.0001, 0)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded flex-1 text-[10px]">S fine</button>
            </div>

            {/* Zoom controls */}
            <div className="flex gap-1 mb-1">
              <button onClick={() => adjustMap(0, 0, -1)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded flex-1">-1</button>
              <button onClick={() => adjustMap(0, 0, -0.5)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded flex-1">-0.5</button>
              <button onClick={() => adjustMap(0, 0, -0.1)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded flex-1">-0.1</button>
              <button onClick={() => adjustMap(0, 0, 0.1)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded flex-1">+0.1</button>
              <button onClick={() => adjustMap(0, 0, 0.5)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded flex-1">+0.5</button>
              <button onClick={() => adjustMap(0, 0, 1)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded flex-1">+1</button>
            </div>
            <div className="flex gap-1">
              <button onClick={() => adjustMap(0, 0, -0.05)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded flex-1 text-[10px]">-0.05</button>
              <button onClick={() => adjustMap(0, 0, -0.02)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded flex-1 text-[10px]">-0.02</button>
              <button onClick={() => adjustMap(0, 0, -0.01)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded flex-1 text-[10px]">-0.01</button>
              <button onClick={() => adjustMap(0, 0, 0.01)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded flex-1 text-[10px]">+0.01</button>
              <button onClick={() => adjustMap(0, 0, 0.02)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded flex-1 text-[10px]">+0.02</button>
              <button onClick={() => adjustMap(0, 0, 0.05)} className="bg-gray-200 hover:bg-gray-300 p-1 rounded flex-1 text-[10px]">+0.05</button>
            </div>
          </div>

          {/* Record Button */}
          <div className="mb-3 flex gap-2">
            <button
              type="button"
              onClick={recordPoint}
              className="bg-green-500 hover:bg-green-600 text-white px-3 py-2 rounded flex-1"
            >
              Record Point ({points.length} saved)
            </button>
            <button
              type="button"
              onClick={analyzeData}
              className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded"
              disabled={points.length < 2}
            >
              Analyze
            </button>
            <button
              type="button"
              onClick={clearPoints}
              className="bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded"
            >
              Clear
            </button>
          </div>

          {/* Instructions */}
          <div className="mb-3 p-2 bg-yellow-50 rounded text-[10px]">
            <p className="font-semibold mb-1">How to calibrate:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Draw a small dot on a recognizable landmark in Excalidraw</li>
              <li>Use the map controls above to move the map until that landmark is under your dot</li>
              <li>Click "Record Point" to save this canvas→map pair</li>
              <li>Pan/zoom in Excalidraw to a new position</li>
              <li>Repeat: adjust map, record point</li>
              <li>Collect 5-10 points at different scroll/zoom values</li>
              <li>Click "Analyze" to see the derived formulas</li>
            </ol>
          </div>

          {/* Recorded Points */}
          {points.length > 0 && (
            <div className="mb-3 p-2 bg-gray-50 rounded max-h-32 overflow-y-auto">
              <p className="font-semibold text-gray-600 mb-1">Recorded Points:</p>
              {points.map((p, i) => (
                <div key={p.id} className="text-[10px] py-1 border-b border-gray-200">
                  <span className="font-semibold">#{i + 1}</span>
                  {' '}C:({p.canvas.scrollX.toFixed(0)},{p.canvas.scrollY.toFixed(0)}) z{p.canvas.zoom.toFixed(2)}
                  {' → '}M:({p.expectedMap.lng.toFixed(4)},{p.expectedMap.lat.toFixed(4)}) z{p.expectedMap.zoom.toFixed(1)}
                </div>
              ))}
            </div>
          )}

          {/* Analysis Output */}
          {analysis && (
            <div className="p-2 bg-gray-900 text-green-400 rounded max-h-64 overflow-y-auto">
              <pre className="text-[10px] whitespace-pre-wrap">{analysis}</pre>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export const CalibrationCollector = memo(CalibrationCollectorComponent)
