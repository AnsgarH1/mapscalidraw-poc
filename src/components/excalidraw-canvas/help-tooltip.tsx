import { HelpCircle, Move, ZoomIn } from 'lucide-react'
import { memo, useCallback, useState } from 'react'

import type { Theme } from '@/hooks/use-theme'

interface HelpTooltipProps {
  theme: Theme
}

interface HelpItemProps {
  icon: React.ReactNode
  title: string
  description: string
  isDark: boolean
}

const HelpItem = ({ icon, title, description, isDark }: HelpItemProps) => {
  if (isDark) {
    return (
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded flex items-center justify-center bg-muted">
          {icon}
        </div>
        <div className="text-sm">
          <p className="font-medium text-foreground">{title}</p>
          <p className="text-muted-foreground">{description}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded flex items-center justify-center bg-gray-100">
        {icon}
      </div>
      <div className="text-sm">
        <p className="font-medium text-gray-900">{title}</p>
        <p className="text-gray-500">{description}</p>
      </div>
    </div>
  )
}

const HelpItemMemo = memo(HelpItem)

const HelpTooltipComponent = ({ theme }: HelpTooltipProps) => {
  const [showHelp, setShowHelp] = useState(false)
  const isDark = theme === 'dark'

  const toggleHelp = useCallback(() => {
    setShowHelp(prev => !prev)
  }, [])

  // Dark mode rendering
  if (isDark) {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={toggleHelp}
          className="flex items-center justify-center w-9 h-9 rounded-lg border shadow-sm transition-colors bg-secondary border-border hover:bg-muted"
          title="Navigation help"
        >
          <HelpCircle className="w-5 h-5 text-foreground" />
        </button>
        {showHelp && (
          <div className="absolute top-12 right-0 rounded-lg shadow-lg border p-4 w-72 z-50 bg-card border-border">
            <h3 className="font-semibold mb-3 text-foreground">Navigation</h3>
            <div className="space-y-3">
              <HelpItemMemo
                icon={<Move className="w-4 h-4 text-foreground" />}
                title="Pan"
                description="Middle mouse · Hand tool + drag · Touchpad two-finger"
                isDark={isDark}
              />
              <HelpItemMemo
                icon={<ZoomIn className="w-4 h-4 text-foreground" />}
                title="Zoom"
                description="Ctrl + scroll · Touchpad pinch"
                isDark={isDark}
              />
            </div>
          </div>
        )}
      </div>
    )
  }

  // Light mode rendering
  return (
    <div className="relative">
      <button
        type="button"
        onClick={toggleHelp}
        className="flex items-center justify-center w-9 h-9 rounded-lg border shadow-sm transition-colors bg-white border-gray-200 hover:bg-gray-50"
        title="Navigation help"
      >
        <HelpCircle className="w-5 h-5 text-gray-600" />
      </button>
      {showHelp && (
        <div className="absolute top-12 right-0 rounded-lg shadow-lg border p-4 w-72 z-50 bg-white border-gray-200">
          <h3 className="font-semibold mb-3 text-gray-900">Navigation</h3>
          <div className="space-y-3">
            <HelpItemMemo
              icon={<Move className="w-4 h-4 text-gray-600" />}
              title="Pan"
              description="Middle mouse · Hand tool + drag · Touchpad two-finger"
              isDark={isDark}
            />
            <HelpItemMemo
              icon={<ZoomIn className="w-4 h-4 text-gray-600" />}
              title="Zoom"
              description="Ctrl + scroll · Touchpad pinch"
              isDark={isDark}
            />
          </div>
        </div>
      )}
    </div>
  )
}

export const HelpTooltip = memo(HelpTooltipComponent)
