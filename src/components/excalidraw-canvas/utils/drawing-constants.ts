/**
 * Drawing constants for Excalidraw zoom-adjusted rendering
 */

/** Base stroke width at zoom level 1.0 */
export const BASE_STROKE_WIDTH = 1

/**
 * Minimum stroke width to prevent lines from becoming invisible
 * At zoom 16x, this gives 0.03 * 16 = 0.48 pixels on screen
 */
export const MIN_STROKE_WIDTH = 0.03

/** Base font size at zoom level 1.0 */
export const BASE_FONT_SIZE = 12

/**
 * Minimum font size - at zoom 16x, this gives 1 * 16 = 16 pixels on screen
 */
export const MIN_FONT_SIZE = 1

/**
 * Calculate zoom-adjusted stroke width
 * @param zoom - Current zoom level
 * @returns Adjusted stroke width
 */
export const calculateAdjustedStrokeWidth = (zoom: number): number => {
  return Math.max(MIN_STROKE_WIDTH, BASE_STROKE_WIDTH / zoom)
}

/**
 * Calculate zoom-adjusted font size
 * @param zoom - Current zoom level
 * @returns Adjusted font size
 */
export const calculateAdjustedFontSize = (zoom: number): number => {
  return Math.max(MIN_FONT_SIZE, Math.round(BASE_FONT_SIZE / zoom))
}
