/**
 * DebugPanel component - Displays sync state and calibration controls.
 *
 * Shows current canvas and map coordinates, calibration dials, and instructions.
 * Only render this in development mode.
 */

import type { CalibrationParams, CanvasViewState, DebugSample, MapViewState } from '../types'
import { memo, useState } from 'react'
import { DEFAULT_CALIBRATION } from '../types'

export interface DebugPanelProps {
  /** Current canvas state */
  canvasState: CanvasViewState
  /** Current map view state */
  mapView: MapViewState
  /** Recent sync samples */
  samples: DebugSample[]
  /** Current calibration */
  calibration: CalibrationParams
  /** Update calibration */
  onCalibrationChange: (params: Partial<CalibrationParams>) => void
  /** Reset callback */
  onReset: () => void
}

/**
 * Debug panel with calibration controls.
 */
function DebugPanelComponent({
  canvasState,
  mapView,
  samples,
  calibration,
  onCalibrationChange,
  onReset,
}: DebugPanelProps) {
  const [showInstructions, setShowInstructions] = useState(false)
  const [showSamples, setShowSamples] = useState(false)

  return (
    <div className="absolute bottom-2 right-2 bg-white/95 p-3 rounded shadow-lg z-50 text-xs font-mono max-w-md max-h-[90vh] overflow-y-auto">
      <h3 className="font-bold text-sm mb-2">Calibration Panel</h3>

      {/* Current State */}
      <div className="mb-3 grid grid-cols-2 gap-2">
        <div>
          <p className="font-semibold text-gray-600">Canvas:</p>
          <p>
            x:
            {canvasState.scrollX.toFixed(1)}
          </p>
          <p>
            y:
            {canvasState.scrollY.toFixed(1)}
          </p>
          <p>
            zoom:
            {canvasState.zoom.toFixed(3)}
          </p>
        </div>
        <div>
          <p className="font-semibold text-gray-600">Map:</p>
          <p>
            lat:
            {mapView.lat.toFixed(6)}
          </p>
          <p>
            lng:
            {mapView.lng.toFixed(6)}
          </p>
          <p>
            zoom:
            {mapView.zoom.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Calibration Controls */}
      <div className="mb-3 pt-2 border-t border-gray-200">
        <p className="font-semibold text-gray-600 mb-2">Calibration Dials:</p>

        {/* Pan Scale X */}
        <div className="mb-2">
          <div className="flex justify-between">
            <label>Pan Scale X:</label>
            <span>{calibration.panScaleX.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0.1"
            max="5"
            step="0.05"
            value={calibration.panScaleX}
            onChange={e => onCalibrationChange({ panScaleX: Number.parseFloat(e.target.value) })}
            className="w-full"
          />
        </div>

        {/* Pan Scale Y */}
        <div className="mb-2">
          <div className="flex justify-between">
            <label>Pan Scale Y:</label>
            <span>{calibration.panScaleY.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0.1"
            max="5"
            step="0.05"
            value={calibration.panScaleY}
            onChange={e => onCalibrationChange({ panScaleY: Number.parseFloat(e.target.value) })}
            className="w-full"
          />
        </div>

        {/* Zoom Scale */}
        <div className="mb-2">
          <div className="flex justify-between">
            <label>Zoom Scale:</label>
            <span>{calibration.zoomScale.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0.1"
            max="3"
            step="0.05"
            value={calibration.zoomScale}
            onChange={e => onCalibrationChange({ zoomScale: Number.parseFloat(e.target.value) })}
            className="w-full"
          />
        </div>

        {/* Invert toggles */}
        <div className="flex gap-4 mb-2">
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={calibration.invertX}
              onChange={e => onCalibrationChange({ invertX: e.target.checked })}
            />
            Invert X
          </label>
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={calibration.invertY}
              onChange={e => onCalibrationChange({ invertY: e.target.checked })}
            />
            Invert Y
          </label>
        </div>

        {/* Reset calibration */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onCalibrationChange(DEFAULT_CALIBRATION)}
            className="bg-gray-200 hover:bg-gray-300 px-2 py-1 rounded text-xs"
          >
            Reset Calibration
          </button>
          <button
            type="button"
            onClick={onReset}
            className="bg-gray-200 hover:bg-gray-300 px-2 py-1 rounded text-xs"
          >
            Reset Position
          </button>
        </div>
      </div>

      {/* Current calibration values (for copying) */}
      <div className="mb-3 pt-2 border-t border-gray-200">
        <p className="font-semibold text-gray-600 mb-1">Current Values (copy to code):</p>
        <pre className="bg-gray-100 p-2 rounded text-[10px] overflow-x-auto">
          {`{
  panScaleX: ${calibration.panScaleX.toFixed(2)},
  panScaleY: ${calibration.panScaleY.toFixed(2)},
  invertX: ${calibration.invertX},
  invertY: ${calibration.invertY},
  zoomScale: ${calibration.zoomScale.toFixed(2)},
}`}
        </pre>
      </div>

      {/* Instructions toggle */}
      <div className="pt-2 border-t border-gray-200">
        <button
          type="button"
          onClick={() => setShowInstructions(!showInstructions)}
          className="text-blue-600 hover:underline text-xs"
        >
          {showInstructions ? 'Hide' : 'Show'}
          {' '}
          Calibration Instructions
        </button>

        {showInstructions && (
          <div className="mt-2 p-2 bg-blue-50 rounded text-[11px] space-y-2">
            <p className="font-semibold">How to calibrate:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>
                <strong>Draw a reference point</strong>
                {' '}
                in Excalidraw (e.g., a dot on a landmark)
              </li>
              <li>
                <strong>Pan left/right</strong>
                {' '}
                - If the map moves the wrong direction, toggle
                <em>Invert X</em>
              </li>
              <li>
                <strong>Pan up/down</strong>
                {' '}
                - If the map moves the wrong direction, toggle
                <em>Invert Y</em>
              </li>
              <li>
                <strong>Pan and check speed</strong>
                {' '}
                - If the map moves faster than your drawing:
                <ul className="list-disc list-inside ml-4">
                  <li>Decrease Pan Scale X/Y until they match</li>
                  <li>Try values around 0.5-1.0</li>
                </ul>
              </li>
              <li>
                <strong>Zoom in/out</strong>
                {' '}
                - If the map zooms more than the canvas:
                <ul className="list-disc list-inside ml-4">
                  <li>Decrease Zoom Scale until they match</li>
                  <li>Try values around 0.5-1.0</li>
                </ul>
              </li>
              <li>
                <strong>Copy the values</strong>
                {' '}
                from the box above once calibrated
              </li>
            </ol>
          </div>
        )}
      </div>

      {/* Samples toggle */}
      {samples.length > 0 && (
        <div className="pt-2 border-t border-gray-200">
          <button
            type="button"
            onClick={() => setShowSamples(!showSamples)}
            className="text-blue-600 hover:underline text-xs"
          >
            {showSamples ? 'Hide' : 'Show'}
            {' '}
            Recent Samples (
            {samples.length}
            )
          </button>

          {showSamples && (
            <div className="mt-2 max-h-32 overflow-y-auto">
              {samples.slice(-5).map(sample => (
                <div key={sample.timestamp} className="text-[10px] py-1 border-b border-gray-100">
                  <p>
                    C: (
                    {sample.canvas.scrollX.toFixed(0)}
                    ,
                    {sample.canvas.scrollY.toFixed(0)}
                    ) z
                    {sample.canvas.zoom.toFixed(2)}
                  </p>
                  <p>
                    M: (
                    {sample.map.lat.toFixed(4)}
                    ,
                    {sample.map.lng.toFixed(4)}
                    ) z
                    {sample.map.zoom.toFixed(1)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export const DebugPanel = memo(DebugPanelComponent)
