# AGENTS.md - Coding Agent Guidelines

This document provides guidelines for AI coding agents working in this repository.

## Project Overview

A proof-of-concept drawing tool that uses Excalidraw to draw on Maps (MapLibre GL).
The canvas viewport is synchronized with the map - drawings stay fixed in geographic space.

**Tech Stack:** React 18 + TypeScript + Vite + Tailwind CSS v4 + shadcn/ui

## Build/Lint/Test Commands

```bash
# Package manager: pnpm (required)
pnpm install          # Install dependencies

# Development
pnpm dev              # Start dev server (Vite)

# Build
pnpm build            # TypeScript check + Vite build (tsc -b && vite build)

# Linting
pnpm lint             # ESLint with auto-fix (eslint --fix)

# Preview production build
pnpm preview          # Preview built app
```
**Note:** Always assume a dev server is already running.

**Note:** No test framework is configured. If adding tests, consider Vitest (Vite-native).

## Code Style Guidelines

This project uses [@antfu/eslint-config](https://github.com/antfu/eslint-config) with React support.
ESLint handles both linting AND formatting (no Prettier).

### Formatting Rules

- **No semicolons** - Omit trailing semicolons
- **Single quotes** for strings
- **2-space indentation**
- **No trailing commas** in single-line, **trailing commas** in multi-line
- **Max line length:** Not strictly enforced, but keep lines readable (~100-120 chars)

### Import Organization

Imports are automatically sorted by ESLint. Follow this order:
1. Type imports (with `type` keyword)
2. External packages (react, libraries)
3. Internal aliases (`@/...`)
4. Relative imports (`../`, `./`)

```typescript
import type { CanvasViewState, MapViewState } from '../types'
import { Map } from '@vis.gl/react-maplibre'
import { memo, useCallback, useMemo } from 'react'
import { DEFAULT_CONFIG } from '../lib/constants'
import 'maplibre-gl/dist/maplibre-gl.css'
```

### TypeScript Guidelines

- **Strict mode enabled** - No implicit any, strict null checks
- **Use `interface` for object shapes**, `type` for unions/intersections
- **Explicit return types** for exported functions
- **Use `as const`** for literal objects that shouldn't be widened
- **Prefer `type` imports** when importing only types

### Path Aliases

Use `@/` alias for imports from `src/`:

```typescript
import type { LngLat } from '@/types'
import { cn } from '@/lib/utils'
```

### Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Components | PascalCase | `ExcalidrawCanvas`, `MapView` |
| Hooks | camelCase with `use` prefix | `useMapCanvasSync` |
| Functions | camelCase | `canvasToMapView`, `handleChange` |
| Constants | SCREAMING_SNAKE_CASE | `TILE_SIZE`, `MAX_DEBUG_SAMPLES` |
| Interfaces/Types | PascalCase | `MapViewState`, `SyncConfig` |
| Files (components) | PascalCase.tsx | `ExcalidrawCanvas.tsx` |
| Files (utilities) | camelCase.ts | `coordinates.ts`, `utils.ts` |

### React Component Patterns

- **Use `memo()` for components** receiving stable props
- **Export named component** at bottom of file
- **Define props interface** with JSDoc comments
- **Use `useCallback` and `useMemo`** for expensive computations and stable references

```typescript
export interface MapViewProps {
  /** Current map view state (lng, lat, zoom) */
  viewState: MapViewState
  /** Callback when map view changes */
  onViewChange: (viewState: MapViewState) => void
}

function MapViewComponent({ viewState, onViewChange }: MapViewProps) {
  const handleMove = useCallback((evt: ViewStateChangeEvent) => {
    onViewChange({
      lng: evt.viewState.longitude,
      lat: evt.viewState.latitude,
      zoom: evt.viewState.zoom,
    })
  }, [onViewChange])

  return <Map onMove={handleMove} />
}

export const MapView = memo(MapViewComponent)
```

### Error Handling

- **Use try/catch** for localStorage and external API calls
- **Log errors to console** with `console.error`
- **Provide fallback values** when operations fail
- **Don't throw in React components** - handle gracefully

### Documentation

- **JSDoc comments** for exported functions, interfaces, and complex logic
- **File-level docstrings** explaining the module's purpose
- **Inline comments** for non-obvious algorithms (especially coordinate math)

## Project Structure

```
src/
├── components/          # React components
│   ├── ui/              # shadcn/ui components (auto-generated)
│   ├── CalibrationCollector.tsx  # Dev tool for coordinate calibration
│   ├── DebugPanel.tsx   # Dev tool for debugging map/canvas sync
│   ├── ExcalidrawCanvas.tsx
│   ├── MapView.tsx
│   └── ...
├── hooks/               # Custom React hooks
│   ├── useMapCanvasSync.ts  # Map-canvas coordinate sync
│   └── useTheme.ts      # Theme management (dark/light mode)
├── lib/                 # Utilities and helpers
│   ├── constants.ts     # App configuration (MAP_STYLES, DEFAULT_CONFIG)
│   ├── coordinates.ts   # Geo/canvas math
│   └── utils.ts         # General utilities (cn, etc.)
├── types/               # TypeScript type definitions
│   └── index.ts
├── App.tsx              # Main app component
├── main.tsx             # Entry point
└── index.css            # Tailwind + theme + Excalidraw CSS overrides
```

## UI Components

This project uses [shadcn/ui](https://ui.shadcn.com/) with a custom generated theme.
Add components via: `pnpm dlx shadcn@latest add <component>`

### Excalidraw UI Customization

**Important:** New UI elements should be integrated into Excalidraw's built-in UI system rather than
rendered as separate overlays. Excalidraw provides child components for customization:

- `<MainMenu>` - Customize the hamburger menu (add items, separators, default actions)
- `<WelcomeScreen>` - Customize the initial welcome overlay
- `<Sidebar>` - Add custom sidebar panels
- `<Footer>` - Add content to the footer area
- `<LiveCollaborationTrigger>` - Collaboration UI trigger

Also available via props:
- `renderTopRightUI` - Render custom UI in top-right corner
- `UIOptions` - Configure which default UI elements to show/hide

See existing usage in `src/components/ExcalidrawCanvas.tsx` and the official docs:
https://docs.excalidraw.com/docs/@excalidraw/excalidraw/api/children-components

## Theming

The app supports light and dark modes with a custom color scheme.

### Theme Hook

Use `useTheme()` hook from `src/hooks/useTheme.ts`:
- Returns `{ theme, toggleTheme, setTheme }`
- Persists preference to localStorage
- Respects system preference on first load
- Applies `.dark` class to `<html>` element

### Map Styles

Map styles are defined in `src/lib/constants.ts`:
- **Light:** OpenFreeMap Positron (clean, minimal)
- **Dark:** CartoDB Dark Matter

### Excalidraw Theming

Excalidraw UI is themed via CSS variables in `src/index.css`:
- Variables are mapped to shadcn CSS variables (e.g., `var(--primary)`, `var(--background)`)
- Light mode: `.excalidraw` selector
- Dark mode: `.excalidraw.theme--dark` selector
- Pass `theme` prop to `<Excalidraw>` component

Reference: https://docs.excalidraw.com/docs/@excalidraw/excalidraw/customizing-styles

## Key Dependencies

- `@excalidraw/excalidraw` - Drawing canvas
- `maplibre-gl` / `@vis.gl/react-maplibre` - Map rendering
- `tailwindcss` v4 with `@tailwindcss/vite`
- `lucide-react` - Icons

## IDE Setup

VSCode settings are configured in `.vscode/settings.json`:
- ESLint is the formatter (Prettier disabled)
- Auto-fix on save enabled
- Stylistic rules silenced in IDE to reduce noise
