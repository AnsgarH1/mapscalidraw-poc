# Mapscalidraw

A proof-of-concept drawing tool that combines [Excalidraw](https://excalidraw.com/) with [MapLibre GL](https://maplibre.org/) maps. Draw sketches, annotations, and diagrams that stay fixed in geographic space.

## Features

- **Draw on Maps** - Use Excalidraw's full drawing toolkit on top of interactive maps
- **Geographic Anchoring** - Drawings stay fixed to their geographic location as you pan and zoom
- **Dark/Light Mode** - Toggle between themes with matching map styles
- **Auto-locate** - Automatically centers on your location (with permission)
- **Persistent Drawings** - Drawings are saved to localStorage

## Controls

| Action | Control |
|--------|---------|
| Pan | Middle mouse drag |
| Zoom | Ctrl + scroll |
| Draw | Use Excalidraw toolbar (left side) |
| Toggle theme | Menu (hamburger) > Light/Dark mode |
| Locate me | Menu > Locate me |
| Scroll to drawings | Menu > Scroll to content |

## Getting Started

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Build for production
pnpm build
```

## Tech Stack

- **React 18** + **TypeScript**
- **Vite** - Build tool
- **Excalidraw** - Drawing canvas
- **MapLibre GL** / **react-maplibre** - Map rendering
- **Tailwind CSS v4** + **shadcn/ui** - Styling
- **OpenFreeMap Positron** (light) / **CartoDB Dark Matter** (dark) 

## Project Status

This is an early proof-of-concept. Current state:

- [x] Render Excalidraw with transparent background
- [x] Render interactive map layer
- [x] Sync canvas viewport with map (pan & zoom)
- [x] Geographic coordinate mapping
- [x] Dark/light/satellite map styles
- [x] Dark/light mode theming
- [x] Persist drawings to localStorage
- [ ] Custom tiling server config
- [ ] Export as image (via Excalidraw built-in, but including the map)
- [ ] Add custom GeoJSON layers
- [ ] Collaborative editing
- [ ] Cloud storage for drawings

## License

MIT
