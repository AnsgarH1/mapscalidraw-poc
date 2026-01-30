/**
 * Hook to track window viewport size.
 * Updates on window resize events.
 */

import { useEffect, useState } from 'react'

export interface ViewportSize {
  width: number
  height: number
}

/**
 * Returns the current viewport size and updates on window resize.
 */
export const useViewportSize = (): ViewportSize => {
  const [size, setSize] = useState<ViewportSize>({
    width: window.innerWidth,
    height: window.innerHeight,
  })

  useEffect(() => {
    const handleResize = () => {
      setSize({
        width: window.innerWidth,
        height: window.innerHeight,
      })
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return size
}
