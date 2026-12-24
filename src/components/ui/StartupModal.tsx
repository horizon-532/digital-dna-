import { ArrowRight, Compass, FolderPlus, RefreshCw, X } from 'lucide-react';

interface StartupModalProps {
  projectCount: number;
  onNewProject: () => void;
  onExistingProject: () => void;
  onExplore: () => void;
}

export function StartupModal({
  projectCount,
  onNewProject,
  onExistingProject,
  onExplore,
}: StartupModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03060f]/68 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="startup-greeting-title"
    >
      <div className="animate-fade-up relative w-full max-w-[540px] rounded-lg border border-slate-500/25 bg-[#070d1c]/96 p-8 shadow-2xl">
        <button
          type="button"
          onClick={onExplore}
          className="absolute top-4 right-4 rounded-md p-2 text-[#9fb0c9] transition-colors hover:bg-slate-800/80 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38bdf8]"
          aria-label="Dismiss greeting and explore universe"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="font-display text-xs font-medium tracking-[0.26em] text-[#f5b942]">
          DIGITAL DNA
        </p>

        <h1
          id="startup-greeting-title"
          className="font-display mt-3 text-[clamp(1.85rem,3vw,2.4rem)] font-semibold tracking-tight text-white"
          style={{ textWrap: 'balance' }}
        >
          Welcome back, Inder.
        </h1>

        <p className="mt-2.5 text-[15px] leading-relaxed text-[#b2c2da]">
          Did you work on anything new or update an existing project?
        </p>

        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={onNewProject}
            className="group flex flex-col justify-between rounded-md border border-[#f5b942]/45 bg-[#121a2d] p-5 text-left transition-colors hover:border-[#f5b942] hover:bg-[#172138] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5b942]"
          >
            <div className="flex items-center justify-between">
              <FolderPlus className="h-5 w-5 text-[#f5b942]" />
              <ArrowRight className="h-4 w-4 text-[#9fb0c9] transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
            </div>
            <div className="mt-5">
              <p className="font-display text-sm font-semibold tracking-wide text-white">
                New Project
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#9fb0c9]">
                Launch a new planet into your solar system.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onExistingProject}
            className="group flex flex-col justify-between rounded-md border border-slate-500/30 bg-[#0d1529] p-5 text-left transition-colors hover:border-[#38bdf8]/75 hover:bg-[#121d36] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
          >
            <div className="flex items-center justify-between">
              <RefreshCw className="h-5 w-5 text-[#38bdf8]" />
              <ArrowRight className="h-4 w-4 text-[#9fb0c9] transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
            </div>
            <div className="mt-5">
              <p className="font-display text-sm font-semibold tracking-wide text-white">
                Existing Project
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#9fb0c9]">
                Record updates across {projectCount}{' '}
                {projectCount === 1 ? 'planet' : 'planets'}.
              </p>
            </div>
          </button>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-slate-600/20 pt-4">
          <span className="text-xs text-[#6c7f9e]">
            Stored locally in IndexedDB · No cloud required
          </span>
          <button
            type="button"
            onClick={onExplore}
            className="flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-[#cbd5e1] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38bdf8]"
          >
            <Compass className="h-3.5 w-3.5 text-[#38bdf8]" />
            <span>Explore Universe</span>
          </button>
        </div>
      </div>
    </div>
  );
}
