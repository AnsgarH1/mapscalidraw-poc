/**
 * useGeolocation hook - Handles browser geolocation API.
 *
 * Provides auto-locate on mount and manual locate functionality.
 */

import { useCallback, useEffect, useRef, useState } from 'react'

/** Geolocation options */
const GEOLOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 10000,
}

/** Delay before auto-locate to let app stabilize */
const AUTO_LOCATE_DELAY_MS = 100

export interface UseGeolocationOptions {
  /** Auto-locate user on mount (default: true) */
  autoLocate?: boolean
  /** Callback when location is found */
  onLocationFound?: (coords: { lng: number, lat: number }) => void
}

export interface UseGeolocationReturn {
  /** Whether currently locating */
  isLocating: boolean
  /** Trigger manual geolocation */
  locateUser: () => void
}

/**
 * Hook to handle browser geolocation.
 *
 * Usage:
 * ```tsx
 * const { isLocating, locateUser } = useGeolocation({
 *   onLocationFound: ({ lng, lat }) => setMapView({ lng, lat, zoom: 14 })
 * })
 * ```
 */
export const useGeolocation = (options: UseGeolocationOptions = {}): UseGeolocationReturn => {
  const { autoLocate = true, onLocationFound } = options

  const [isLocating, setIsLocating] = useState(false)
  const hasAutoLocatedRef = useRef(false)
  const onLocationFoundRef = useRef(onLocationFound)

  // Keep callback ref updated
  onLocationFoundRef.current = onLocationFound

  // Auto-locate on mount
  useEffect(() => {
    if (!autoLocate || !navigator.geolocation)
      return

    const timeoutId = setTimeout(() => {
      if (hasAutoLocatedRef.current)
        return
      hasAutoLocatedRef.current = true

      setIsLocating(true)
      navigator.geolocation.getCurrentPosition(
        (position) => {
          onLocationFoundRef.current?.({
            lng: position.coords.longitude,
            lat: position.coords.latitude,
          })
          setIsLocating(false)
        },
        (error) => {
          console.error('Auto-locate error:', error)
          setIsLocating(false)
        },
        GEOLOCATION_OPTIONS,
      )
    }, AUTO_LOCATE_DELAY_MS)

    return () => clearTimeout(timeoutId)
  }, [autoLocate])

  // Manual locate
  const locateUser = useCallback(() => {
    if (!navigator.geolocation) {
      console.warn('Geolocation is not supported by your browser')
      return
    }

    hasAutoLocatedRef.current = true
    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onLocationFoundRef.current?.({
          lng: position.coords.longitude,
          lat: position.coords.latitude,
        })
        setIsLocating(false)
      },
      (error) => {
        console.error('Geolocation error:', error)
        setIsLocating(false)
      },
      GEOLOCATION_OPTIONS,
    )
  }, [])

  return { isLocating, locateUser }
}
