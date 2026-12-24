import { useRef, useState } from 'react';
import { Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import { ProjectRecord, UniversePreferences } from '../../types/universe';
import {
  downloadBackupJson,
  validateBackupJson,
} from '../../db/universeDb';

interface ArchiveViewProps {
  projects: ProjectRecord[];
  connectionCount: number;
  preferences: UniversePreferences;
  onUpdatePreferences: (patch: Partial<UniversePreferences>) => void;
  onImportProjects: (incoming: ProjectRecord[], mode: 'merge' | 'replace') => Promise<void>;
  onRestoreSamples: () => Promise<void>;
  onClearAll: () => Promise<void>;
}

export function ArchiveView({
  projects,
  connectionCount,
  preferences,
  onUpdatePreferences,
  onImportProjects,
  onRestoreSamples,
  onClearAll,
}: ArchiveViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const totalSatellites = projects.reduce((sum, p) => sum + p.satellites.length, 0);
  const totalUpdates = projects.reduce((sum, p) => sum + p.updates.length, 0);

  function handleExport() {
    downloadBackupJson(projects);
    setErrorMessage('');
    setStatusMessage(`Exported ${projects.length} projects to a portable JSON backup.`);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage('');
    setStatusMessage('');

    try {
      const text = await file.text();
      const validated = validateBackupJson(text);
      await onImportProjects(validated, importMode);
      setStatusMessage(
        `${importMode === 'replace' ? 'Replaced' : 'Merged'} ${validated.length} projects from ${file.name}.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to parse backup file.'
      );
    } finally {
      e.target.value = '';
    }
  }

  return (
    <div className="pointer-events-auto fixed inset-0 top-14 z-20 flex justify-center overflow-hidden bg-[#040711]/94">
      <div className="space-scroll h-full w-full max-w-[820px] overflow-y-auto px-6 py-10">
        <div className="border-b border-slate-600/25 pb-6">
          <h1 className="font-display text-2xl font-semibold text-white">
            Project Memory Archive
          </h1>
          <p className="mt-1 text-sm text-[#9fb0c9]">
            All planets, satellites, timelines, and preferences are stored locally in IndexedDB inside your browser.
          </p>
        </div>

        {/* Summary figures strip */}
        <div className="grid grid-cols-2 gap-6 border-b border-slate-700/35 py-6 sm:grid-cols-4">
          <div>
            <p className="font-display text-2xl font-semibold tabular-nums text-white">
              {projects.length}
            </p>
            <p className="mt-0.5 text-xs text-[#9fb0c9]">Projects / Planets</p>
          </div>
          <div>
            <p className="font-display text-2xl font-semibold tabular-nums text-white">
              {totalSatellites}
            </p>
            <p className="mt-0.5 text-xs text-[#9fb0c9]">Satellites</p>
          </div>
          <div>
            <p className="font-display text-2xl font-semibold tabular-nums text-white">
              {totalUpdates}
            </p>
            <p className="mt-0.5 text-xs text-[#9fb0c9]">Timeline Updates</p>
          </div>
          <div>
            <p className="font-display text-2xl font-semibold tabular-nums text-white">
              {connectionCount}
            </p>
            <p className="mt-0.5 text-xs text-[#9fb0c9]">Project Links</p>
          </div>
        </div>

        {statusMessage && (
          <div className="mt-6 rounded-md border border-[#38bdf8]/40 bg-[#0b1f33] px-4 py-3 text-xs text-[#bae6fd]">
            {statusMessage}
          </div>
        )}

        {errorMessage && (
          <div className="mt-6 rounded-md border border-rose-500/40 bg-rose-950/35 px-4 py-3 text-xs text-rose-200">
            {errorMessage}
          </div>
        )}

        {/* Export / Import */}
        <section className="space-y-6 py-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-700/35 pb-6">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Export Universe Backup
              </h2>
              <p className="mt-1 text-xs text-[#9fb0c9]">
                Download a complete portable JSON archive of your solar system.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center gap-2 rounded-md bg-[#f5b942] px-4 py-2 text-xs font-semibold text-[#0a0f1d] transition-colors hover:bg-[#fcd34d]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export JSON</span>
            </button>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-700/35 pb-6">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Import Backup File
              </h2>
              <p className="mt-1 text-xs text-[#9fb0c9]">
                Restore from a previously exported DIGITAL DNA JSON backup.
              </p>
              <div className="mt-3 flex items-center gap-4 text-xs text-[#cbd5e1]">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="import-mode"
                    checked={importMode === 'merge'}
                    onChange={() => setImportMode('merge')}
                    className="accent-[#38bdf8]"
                  />
                  <span>Merge with current projects</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="import-mode"
                    checked={importMode === 'replace'}
                    onChange={() => setImportMode('replace')}
                    className="accent-[#38bdf8]"
                  />
                  <span>Replace entire universe</span>
                </label>
              </div>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 rounded-md border border-slate-500/40 bg-[#0d1529] px-4 py-2 text-xs font-medium text-white transition-colors hover:border-[#38bdf8]"
              >
                <Upload className="h-3.5 w-3.5 text-[#38bdf8]" />
                <span>Choose JSON File</span>
              </button>
            </div>
          </div>

          {/* Startup preference */}
          <div className="flex items-center justify-between gap-4 border-b border-slate-700/35 pb-6">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Startup Check-In Greeting
              </h2>
              <p className="mt-1 text-xs text-[#9fb0c9]">
                Show &ldquo;Welcome back, Inder.&rdquo; when the app launches.
              </p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#e6edf7]">
              <input
                type="checkbox"
                checked={preferences.showGreetingOnLaunch}
                onChange={(e) =>
                  onUpdatePreferences({ showGreetingOnLaunch: e.target.checked })
                }
                className="h-4 w-4 accent-[#38bdf8]"
              />
              <span>{preferences.showGreetingOnLaunch ? 'Enabled' : 'Disabled'}</span>
            </label>
          </div>

          {/* Sample & Reset */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Universe Reset
              </h2>
              <p className="mt-1 text-xs text-[#9fb0c9]">
                Reload starter planets or start from a completely empty solar system around INDER.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onRestoreSamples();
                  setErrorMessage('');
                  setStatusMessage('Restored the 6 starter projects.');
                }}
                className="flex items-center gap-1.5 rounded-md border border-slate-600/50 bg-[#0d1529] px-3.5 py-2 text-xs font-medium text-[#e6edf7] hover:border-[#38bdf8]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Load Starters</span>
              </button>

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="flex items-center gap-1.5 rounded-md border border-rose-500/40 px-3.5 py-2 text-xs font-medium text-rose-200 hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear All</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 rounded-md border border-rose-500/50 bg-rose-950/35 px-3 py-1.5">
                  <span className="text-xs text-rose-200">Clear everything?</span>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="text-xs text-[#cbd5e1] hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await onClearAll();
                      setConfirmClear(false);
                      setErrorMessage('');
                      setStatusMessage('All planets cleared. Your universe is ready for fresh projects.');
                    }}
                    className="rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    Confirm
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
