import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, Map } from 'lucide-react'

import { TilingServerSelector } from '@/components/tiling-server-selector'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useMapStore } from '@/stores'

const SettingsComponent = () => {
  const activeStyleId = useMapStore(state => state.activeStyleId)
  const customStyles = useMapStore(state => state.customStyles)
  const setActiveStyle = useMapStore(state => state.setActiveStyle)
  const addCustomStyle = useMapStore(state => state.addCustomStyle)
  const removeCustomStyle = useMapStore(state => state.removeCustomStyle)
  const verifyTileUrl = useMapStore(state => state.verifyTileUrl)

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link to="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
            <p className="text-muted-foreground">Manage your map preferences and tiling servers</p>
          </div>
        </div>

        <div className="space-y-6">
          {/* Map Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Map className="h-5 w-5" />
                Map Configuration
              </CardTitle>
              <CardDescription>
                Configure map preferences and select your preferred tile server below
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Use the Tiling Servers section below to choose your active map style and manage custom tile sources.
              </p>
            </CardContent>
          </Card>

          {/* Tiling Servers */}
          <TilingServerSelector
            activeStyleId={activeStyleId}
            customStyles={customStyles}
            onStyleChange={setActiveStyle}
            onAddStyle={addCustomStyle}
            onRemoveStyle={removeCustomStyle}
            onVerifyUrl={verifyTileUrl}
          />
        </div>
      </div>
    </div>
  )
}

export const Route = createFileRoute('/settings')({
  component: SettingsComponent,
})
