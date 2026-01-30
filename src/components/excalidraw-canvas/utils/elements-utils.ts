import type { ExcalidrawElement } from '@excalidraw/excalidraw/types/element/types'

export interface BoundingBox {
  centerX: number
  centerY: number
  width: number
  height: number
}

/**
 * Calculate bounding box of elements in canvas coordinates
 * @param elements - Array of Excalidraw elements
 * @returns Bounding box or null if no non-deleted elements
 */
export const getElementsBoundingBox = (
  elements: readonly ExcalidrawElement[],
): BoundingBox | null => {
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
