/**
 * TilingServerSelector - Component for selecting and managing map tile servers.
 *
 * This component provides:
 * - List of all available tile servers (built-in + custom)
 * - Selection of the active tile server
 * - Ability to add custom tile servers via modal with URL verification
 * - Ability to delete custom tile servers
 */

import { AlertCircle, Check, Layers, Loader2, Map, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'

import type { CustomMapStyle } from '@/stores/map-store'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { MAP_STYLES } from '@/lib/constants'

type VerificationStatus = 'idle' | 'loading' | 'success' | 'error'

interface TilingServerSelectorProps {
  /** Currently active style ID */
  activeStyleId: string
  /** Array of custom styles */
  customStyles: CustomMapStyle[]
  /** Callback when active style changes */
  onStyleChange: (styleId: string) => void
  /** Callback to add a new custom style */
  onAddStyle: (style: { name: string, url: string, attribution: string }) => void
  /** Callback to remove a custom style */
  onRemoveStyle: (id: string) => void
  /** Callback to verify a tile URL */
  onVerifyUrl: (url: string) => Promise<{ success: boolean, error?: string }>
}

export const TilingServerSelector = ({
  activeStyleId,
  customStyles,
  onStyleChange,
  onAddStyle,
  onRemoveStyle,
  onVerifyUrl,
}: TilingServerSelectorProps) => {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [deleteCandidate, setDeleteCandidate] = useState<CustomMapStyle | null>(null)
  const [newStyle, setNewStyle] = useState({
    name: '',
    url: '',
    attribution: '',
  })
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>('idle')
  const [verificationError, setVerificationError] = useState<string | null>(null)

  const handleVerify = async () => {
    if (!newStyle.url)
      return

    setVerificationStatus('loading')
    setVerificationError(null)

    const result = await onVerifyUrl(newStyle.url)

    if (result.success) {
      setVerificationStatus('success')
    }
    else {
      setVerificationStatus('error')
      setVerificationError(result.error || 'Failed to verify tile server')
    }
  }

  const handleAddCustomStyle = () => {
    if (!newStyle.name || !newStyle.url)
      return

    onAddStyle({
      name: newStyle.name,
      url: newStyle.url,
      attribution: newStyle.attribution,
    })

    setNewStyle({ name: '', url: '', attribution: '' })
    setVerificationStatus('idle')
    setVerificationError(null)
    setIsAddDialogOpen(false)
  }

  const handleDeleteCustomStyle = () => {
    if (deleteCandidate) {
      onRemoveStyle(deleteCandidate.id)
      setDeleteCandidate(null)
    }
  }

  const allStyles = [
    ...Object.values(MAP_STYLES).map(style => ({
      id: style.id,
      name: style.label,
      url: typeof style.style === 'string' ? style.style : 'Style specification object',
      isBuiltIn: true,
    })),
    ...customStyles.map(style => ({
      id: style.id,
      name: style.name,
      url: style.url,
      isBuiltIn: false,
    })),
  ]

  const canAdd = newStyle.name && newStyle.url
  const showVerificationWarning = verificationStatus === 'error'

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5" />
            Tiling Servers
          </CardTitle>
          <CardDescription>Configured map tile sources</CardDescription>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Server
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Custom Tile Server</DialogTitle>
              <DialogDescription>
                Add your own XYZ tile server URL. We recommend verifying the URL before adding.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="style-name">Name</Label>
                <Input
                  id="style-name"
                  placeholder="My Custom Map"
                  value={newStyle.name}
                  onChange={e => setNewStyle({ ...newStyle, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="style-url">Tile URL Template</Label>
                <div className="flex gap-2">
                  <Input
                    id="style-url"
                    placeholder="https://example.com/tiles/{z}/{x}/{y}.png"
                    value={newStyle.url}
                    onChange={(e) => {
                      setNewStyle({ ...newStyle, url: e.target.value })
                      setVerificationStatus('idle')
                      setVerificationError(null)
                    }}
                    className="flex-1"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleVerify}
                    disabled={!newStyle.url || verificationStatus === 'loading'}
                    title="Verify tile server"
                  >
                    {verificationStatus === 'loading'
                      ? <Loader2 className="h-4 w-4 animate-spin" />
                      : verificationStatus === 'success'
                        ? <Check className="h-4 w-4 text-green-500" />
                        : <AlertCircle className="h-4 w-4" />}
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Use
                  {' '}
                  {'{z}'}
                  ,
                  {' '}
                  {'{x}'}
                  , and
                  {' '}
                  {'{y}'}
                  {' '}
                  placeholders for tile coordinates
                </p>
              </div>

              {verificationStatus === 'success' && (
                <Alert className="bg-green-50 border-green-200">
                  <Check className="h-4 w-4 text-green-500" />
                  <AlertDescription className="text-green-700">
                    Tile server verified successfully!
                  </AlertDescription>
                </Alert>
              )}

              {showVerificationWarning && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    {verificationError}
                    {' '}
                    You can still add this server, but it may not work.
                  </AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="style-attribution">Attribution (optional)</Label>
                <Input
                  id="style-attribution"
                  placeholder="© Map data provider"
                  value={newStyle.attribution}
                  onChange={e => setNewStyle({ ...newStyle, attribution: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                <X className="mr-2 h-4 w-4" />
                Cancel
              </Button>
              <Button
                onClick={handleAddCustomStyle}
                disabled={!canAdd}
              >
                <Plus className="mr-2 h-4 w-4" />
                {verificationStatus === 'error' ? 'Add Anyway' : 'Add Server'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Active Style Selector */}
        <div className="space-y-2">
          <Label htmlFor="active-style">Active Tile Server</Label>
          <Select value={activeStyleId} onValueChange={onStyleChange}>
            <SelectTrigger id="active-style">
              <SelectValue placeholder="Select a tile server" />
            </SelectTrigger>
            <SelectContent>
              {allStyles.map(style => (
                <SelectItem key={style.id} value={style.id}>
                  {style.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* All Servers List */}
        <div className="space-y-3">
          {allStyles.map(style => (
            <div
              key={style.id}
              className={`flex items-center justify-between rounded-lg border p-3 ${
                style.id === activeStyleId ? 'border-primary bg-primary/5' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted">
                  <Map className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium flex items-center gap-2">
                    {style.name}
                    {style.id === activeStyleId && (
                      <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                        Active
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground truncate">
                    {style.url}
                  </p>
                </div>
              </div>
              {!style.isBuiltIn && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDeleteCandidate(customStyles.find(s => s.id === style.id) || null)}
                  className="text-destructive shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
        </div>
      </CardContent>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteCandidate} onOpenChange={() => setDeleteCandidate(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Tile Server</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;
              {deleteCandidate?.name}
              &quot;? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDeleteCandidate(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteCustomStyle}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
