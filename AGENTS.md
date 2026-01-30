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
- **Function style:** Use arrow functions (`const fn = () => {}`) instead of function declarations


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
| Functions | camelCase (arrow functions) | `const canvasToMapView = () => {}` |
| Constants | SCREAMING_SNAKE_CASE | `TILE_SIZE`, `MAX_DEBUG_SAMPLES` |
| Interfaces/Types | PascalCase | `MapViewState`, `SyncConfig` |
| Files (components) | PascalCase.tsx | `ExcalidrawCanvas.tsx` |
| Files (utilities) | camelCase.ts | `coordinates.ts`, `utils.ts` |

### React Component Patterns

- **Use `memo()` for components** receiving stable props
- **Use arrow functions** for component definitions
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

const MapViewComponent = ({ viewState, onViewChange }: MapViewProps) => {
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
├── components/          # React components (colocated structure)
│   ├── ui/              # shadcn/ui components (auto-generated)
│   ├── excalidraw-canvas/     # Colocated feature folder
│   │   ├── index.tsx            # Barrel export
│   │   ├── excalidraw-canvas.tsx    # Main component
│   │   ├── help-tooltip.tsx         # Sub-component
│   │   ├── hooks/                   # Feature-specific hooks
│   │   │   ├── index.ts
│   │   │   ├── use-excalidraw-api.ts
│   │   │   ├── use-excalidraw-events.ts
│   │   │   ├── use-excalidraw-persistence.ts
│   │   │   └── use-excalidraw-viewport-sync.ts
│   │   └── utils/                   # Feature-specific utilities
│   │       ├── index.ts
│   │       ├── drawing-constants.ts
│   │       ├── elements-utils.ts
│   │       ├── local-storage.ts
│   │       ├── storage-keys.ts
│   │       └── ui-options.ts
│   ├── map-view.tsx     # Simple components stay flat
│   └── ...
├── hooks/               # ONLY shared/global hooks
│   └── use-theme.ts     # Used by multiple components
├── stores/              # Zustand stores
│   ├── map-store.ts
│   ├── ui-store.ts
│   └── index.ts
├── lib/                 # Global utilities (no React)
│   ├── constants.ts     # App configuration (MAP_STYLES, DEFAULT_CONFIG)
│   ├── coordinates.ts   # Geo/canvas math
│   └── utils.ts         # General utilities (cn, etc.)
├── types/               # TypeScript type definitions
│   └── index.ts
├── App.tsx              # Main app component
├── main.tsx             # Entry point
└── index.css            # Tailwind + theme + Excalidraw CSS overrides
```

## Component Colocation Guidelines

When a component grows complex (>150 lines or multiple concerns), colocate related code:

1. **Create a feature folder** named after the component (kebab-case)
2. **Move the component** into the folder as `index.tsx` or `component-name.tsx`
3. **Add hooks/ subfolder** for component-specific hooks (not shared)
4. **Add utils/ subfolder** for pure functions and constants
5. **Create barrel export** (index.ts) for clean imports

### What Goes Where

| Type | Location | Example |
|------|----------|---------|
| Shared hooks | `src/hooks/` | `use-theme.ts` (used by App + components) |
| Component-specific hooks | `components/feature/hooks/` | `use-excalidraw-persistence.ts` |
| Shared utilities | `src/lib/` | `coordinates.ts`, `constants.ts` |
| Component-specific utilities | `components/feature/utils/` | `elements-utils.ts` |
| Sub-components | `components/feature/` | `help-tooltip.tsx` |

### Import Patterns

```typescript
// From outside the feature - use barrel export
import { ExcalidrawCanvas } from '@/components/excalidraw-canvas'

// Inside the feature - use relative imports
import { useExcalidrawPersistence } from './hooks/use-excalidraw-persistence'
import { getElementsBoundingBox } from './utils/elements-utils'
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

See existing usage in `src/components/excalidraw-canvas/` and the official docs:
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
- **Satellite:** ESRI World Imagery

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
- `zustand` - State management

## IDE Setup

VSCode settings are configured in `.vscode/settings.json`:
- ESLint is the formatter (Prettier disabled)
- Auto-fix on save enabled
- Stylistic rules silenced in IDE to reduce noise
