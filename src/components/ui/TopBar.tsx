import { ActiveOverlayView } from '../../types/universe';

interface TopBarProps {
  activeView: ActiveOverlayView;
  onChangeView: (view: ActiveOverlayView) => void;
  onOpenNewProject: () => void;
}

const NAV_ITEMS: { id: ActiveOverlayView; label: string }[] = [
  { id: 'universe', label: 'Universe' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'archive', label: 'Archive' },
  { id: 'guide', label: 'Guide' },
];

export function TopBar({
  activeView,
  onChangeView,
  onOpenNewProject,
}: TopBarProps) {
  return (
    <header className="pointer-events-auto fixed top-0 right-0 left-0 z-30 flex items-center justify-between gap-8 border-b border-slate-500/15 bg-[#050914]/88 px-6 py-3.5">
      {/* Zone 1: Single-line brand wordmark */}
      <button
        type="button"
        onClick={() => onChangeView('universe')}
        className="font-display shrink-0 whitespace-nowrap text-base font-semibold tracking-[0.22em] text-[#f1f5f9] transition-colors hover:text-[#fde68a] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38bdf8]"
      >
        DIGITAL DNA
      </button>

      {/* Zone 2: Clean single-line text navigation */}
      <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              className={`shrink-0 whitespace-nowrap border-b pb-0.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38bdf8] ${
                isActive
                  ? 'border-[#38bdf8] text-white'
                  : 'border-transparent text-[#9fb0c9] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onOpenNewProject}
          className="shrink-0 whitespace-nowrap rounded-md bg-[#f5b942] px-4 py-2 text-xs font-semibold text-[#0a0f1d] transition-colors hover:bg-[#fcd34d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fde68a]"
        >
          New Project
        </button>
      </div>
    </header>
  );
}
