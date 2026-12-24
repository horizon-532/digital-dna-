import {
  ChevronDown,
  ChevronUp,
  Home,
  Link2,
  Orbit,
  Pause,
  Play,
  Sparkles,
  Tag,
} from 'lucide-react';
import { UniversePreferences } from '../../types/universe';

interface ControlDockProps {
  projectCount: number;
  connectionCount: number;
  preferences: UniversePreferences;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onHome: () => void;
  onOpenCheckIn: () => void;
  onUpdatePreferences: (patch: Partial<UniversePreferences>) => void;
}

export function ControlDock({
  projectCount,
  connectionCount,
  preferences,
  isCollapsed,
  onToggleCollapse,
  onHome,
  onOpenCheckIn,
  onUpdatePreferences,
}: ControlDockProps) {
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-20 flex w-full max-w-[min(920px,94vw)] -translate-x-1/2 flex-col items-center">
      {/* Collapse / Expand tab */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto mb-1.5 flex items-center gap-1.5 rounded-t-md border border-b-0 border-slate-500/20 bg-[#070d1c]/92 px-3 py-1 text-[11px] font-medium text-[#9fb0c9] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38bdf8]"
        aria-expanded={!isCollapsed}
      >
        {isCollapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {!isCollapsed && (
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-lg border border-slate-500/25 bg-[#070d1c]/94 px-3 py-2 shadow-2xl sm:flex-nowrap sm:gap-2">
          <button
            type="button"
            onClick={onHome}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium text-[#e6edf7] transition-colors hover:bg-slate-800/80 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38bdf8]"
            title="Return to full solar system (R)"
          >
            <Home className="h-3.5 w-3.5 text-[#f5b942]" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={onOpenCheckIn}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium text-[#e6edf7] transition-colors hover:bg-slate-800/80 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38bdf8]"
            title="Open welcome check-in"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#38bdf8]" />
            <span>Check In</span>
          </button>

          <span className="hidden h-5 w-px bg-slate-600/30 sm:block" aria-hidden="true" />

          <button
            type="button"
            onClick={() => onUpdatePreferences({ isPaused: !preferences.isPaused })}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38bdf8] ${
              preferences.isPaused
                ? 'bg-[#38bdf8]/15 text-[#7dd3fc]'
                : 'text-[#9fb0c9] hover:bg-slate-800/80 hover:text-white'
            }`}
            title="Pause or resume orbital motion (Space)"
          >
            {preferences.isPaused ? (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Pause</span>
              </>
            )}
          </button>

          <div className="flex shrink-0 items-center gap-1.5 px-2">
            <label htmlFor="orbit-speed" className="sr-only">
              Orbit speed
            </label>
            <input
              id="orbit-speed"
              type="range"
              min={0.25}
              max={3}
              step={0.25}
              value={preferences.orbitSpeedMultiplier}
              onChange={(e) =>
                onUpdatePreferences({ orbitSpeedMultiplier: Number(e.target.value) })
              }
              className="h-1 w-16 cursor-pointer accent-[#38bdf8]"
              title="Adjust orbital speed"
            />
            <span className="font-mono-tabular w-8 text-[11px] text-[#9fb0c9]">
              {preferences.orbitSpeedMultiplier.toFixed(1)}x
            </span>
          </div>

          <span className="hidden h-5 w-px bg-slate-600/30 sm:block" aria-hidden="true" />

          <button
            type="button"
            onClick={() => onUpdatePreferences({ showOrbits: !preferences.showOrbits })}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38bdf8] ${
              preferences.showOrbits
                ? 'bg-slate-700/55 text-white'
                : 'text-[#6c7f9e] hover:bg-slate-800/70 hover:text-[#cbd5e1]'
            }`}
            aria-pressed={preferences.showOrbits}
          >
            <Orbit className="h-3.5 w-3.5" />
            <span>Orbits</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdatePreferences({ showConnections: !preferences.showConnections })
            }
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38bdf8] ${
              preferences.showConnections
                ? 'bg-slate-700/55 text-white'
                : 'text-[#6c7f9e] hover:bg-slate-800/70 hover:text-[#cbd5e1]'
            }`}
            aria-pressed={preferences.showConnections}
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>Links</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdatePreferences({ showLabels: !preferences.showLabels })}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38bdf8] ${
              preferences.showLabels
                ? 'bg-slate-700/55 text-white'
                : 'text-[#6c7f9e] hover:bg-slate-800/70 hover:text-[#cbd5e1]'
            }`}
            aria-pressed={preferences.showLabels}
          >
            <Tag className="h-3.5 w-3.5" />
            <span>Labels</span>
          </button>

          <span className="hidden h-5 w-px bg-slate-600/30 md:block" aria-hidden="true" />

          <div className="hidden shrink-0 items-center gap-2 whitespace-nowrap px-1.5 text-[11px] text-[#9fb0c9] md:flex">
            <span className="tabular-nums">{projectCount} worlds</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{connectionCount} links</span>
          </div>
        </div>
      )}
    </div>
  );
}
