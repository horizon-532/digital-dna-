# DIGITAL DNA — Personal Digital Universe

An interactive 3D solar system built with React, TypeScript, Vite, Three.js, React Three Fiber, Drei, and IndexedDB.

**INDER** shines at the center as a glowing golden star. Every project you register becomes a living planet with procedural PBR surface textures, Fresnel atmospheres, optional ring systems, orbiting satellites for features/modules/milestones, and curved glowing arcs linking related projects.

## Local Setup on Kali Linux

Requires Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed in your terminal (default: `http://localhost:3000`).

### Production Build (100% Offline)

```bash
npm run build
npm run preview
```

No paid APIs, subscriptions, or external backend services are required. All textures, shaders, and starfields are procedurally generated in code, and every project is persisted locally in IndexedDB.

## Keyboard Shortcuts

- **Left-drag**: Rotate universe
- **Scroll wheel**: Zoom in / out
- **Right-drag**: Pan camera
- **Click planet**: Smoothly fly in and open the floating inspector panel
- **R**: Return Home to full solar system overview
- **Space**: Pause or resume planetary orbits
- **H**: Hide or show the bottom control dock
- **Esc**: Close active modal or return to overview

## Data Backup & Restore

Open **Archive** in the top navigation bar to:
- Export your entire universe (projects, satellites, updates, links) as a portable JSON file.
- Import a backup with either **Merge** or **Replace** mode.
- Toggle the startup *"Welcome back, Inder."* check-in greeting.
- Load starter planets or clear the universe to start fresh.

## Future Extension Architecture

Clean adapter contracts for optional future upgrades live in `src/services/extensions.ts`:
- `GitHubIntegrationAdapter`
- `LocalFolderMonitorAdapter`
- `DependencyMapperAdapter`
- `ActivityTrackerAdapter`
- `LocalAiSummaryAdapter`
