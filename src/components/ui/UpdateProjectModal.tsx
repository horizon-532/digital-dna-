import { useMemo, useState } from 'react';
import { ArrowLeft, Search, X } from 'lucide-react';
import {
  ProjectRecord,
  ProjectStatus,
  RecordUpdateInput,
} from '../../types/universe';
import {
  PROJECT_STATUSES,
  formatDisplayDate,
  getStatusAccent,
  parseListInput,
} from '../../utils/relations';

interface UpdateProjectModalProps {
  projects: ProjectRecord[];
  initialProjectId?: string | null;
  onClose: () => void;
  onSaveUpdate: (input: RecordUpdateInput) => Promise<void>;
}

export function UpdateProjectModal({
  projects,
  initialProjectId = null,
  onClose,
  onSaveUpdate,
}: UpdateProjectModalProps) {
  const [selectedId, setSelectedId] = useState<string | null>(initialProjectId);
  const [search, setSearch] = useState('');

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedId) || null,
    [projects, selectedId]
  );

  const [title, setTitle] = useState('');
  const [featuresText, setFeaturesText] = useState('');
  const [bugFixesText, setBugFixesText] = useState('');
  const [techChangesText, setTechChangesText] = useState('');
  const [milestonesText, setMilestonesText] = useState('');
  const [status, setStatus] = useState<ProjectStatus>(
    selectedProject?.status || 'Active'
  );
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.technologies.some((t) => t.toLowerCase().includes(q))
    );
  }, [projects, search]);

  function handleSelectProject(proj: ProjectRecord) {
    setSelectedId(proj.id);
    setStatus(proj.status);
    setError('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProject) return;

    const newFeatures = parseListInput(featuresText);
    const bugFixes = parseListInput(bugFixesText);
    const techChanges = parseListInput(techChangesText);
    const milestones = parseListInput(milestonesText);
    const trimmedNotes = notes.trim();
    const statusChanged = status !== selectedProject.status;

    if (
      !title.trim() &&
      newFeatures.length === 0 &&
      bugFixes.length === 0 &&
      techChanges.length === 0 &&
      milestones.length === 0 &&
      !trimmedNotes &&
      !statusChanged
    ) {
      setError('Record at least one change, milestone, status update, or note.');
      return;
    }

    setIsSaving(true);
    setError('');
    try {
      await onSaveUpdate({
        projectId: selectedProject.id,
        title:
          title.trim() ||
          (newFeatures[0]
            ? `Added ${newFeatures[0]}`
            : milestones[0]
            ? `Milestone: ${milestones[0]}`
            : statusChanged
            ? `Status changed to ${status}`
            : 'Progress update'),
        newFeatures,
        bugFixes,
        techChanges,
        milestones,
        status,
        notes: trimmedNotes,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save update.');
      setIsSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03060f]/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-project-title"
    >
      <div className="space-scroll animate-fade-up max-h-[90vh] w-full max-w-[640px] overflow-y-auto rounded-lg border border-slate-500/25 bg-[#070d1c]/98 p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-slate-600/20 pb-4">
          <div className="flex items-center gap-3">
            {selectedProject && !initialProjectId && (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-md p-1.5 text-[#9fb0c9] hover:bg-slate-800 hover:text-white"
                aria-label="Back to project list"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div>
              <h2
                id="update-project-title"
                className="font-display text-xl font-semibold text-white"
              >
                {selectedProject
                  ? 'What have you changed or improved?'
                  : 'Select an Existing Project'}
              </h2>
              <p className="mt-0.5 text-xs text-[#9fb0c9]">
                {selectedProject
                  ? `Recording timeline update for ${selectedProject.name}`
                  : 'Choose a planet to add features, fixes, milestones, or notes'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#9fb0c9] hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!selectedProject ? (
          <div className="mt-5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6c7f9e]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, category, or technology..."
                className="w-full rounded-md border border-slate-600/40 bg-[#0b1326] py-2.5 pr-4 pl-10 text-sm text-white placeholder-[#64748b] focus:border-[#38bdf8] focus:outline-none"
                autoFocus
              />
            </div>

            {filteredProjects.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#9fb0c9]">
                No matching projects found in your universe.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-700/35 border border-slate-700/35 rounded-md">
                {filteredProjects.map((proj) => {
                  const accent = getStatusAccent(proj.status);
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => handleSelectProject(proj)}
                      className="flex w-full items-center justify-between gap-4 bg-[#0a1224] px-4 py-3.5 text-left transition-colors hover:bg-[#101c36]"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span
                          className="h-6 w-6 shrink-0 rounded-full border border-white/15"
                          style={{
                            background: `radial-gradient(circle at 30% 30%, ${proj.planet.secondaryColor}, ${proj.planet.primaryColor} 72%, #020617 100%)`,
                          }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="font-display truncate text-sm font-semibold text-white">
                            {proj.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[#9fb0c9]">
                            {proj.category} ·{' '}
                            <span className={accent.text}>
                              {accent.symbol} {proj.status}
                            </span>{' '}
                            · Updated {formatDisplayDate(proj.updatedAt)}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-tabular shrink-0 text-[11px] text-[#6c7f9e]">
                        {proj.satellites.length} sat
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div className="rounded-md border border-rose-500/40 bg-rose-950/35 px-3.5 py-2.5 text-xs text-rose-200">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="upd-title" className="block text-xs font-medium text-[#cbd5e1]">
                  Update Summary
                </label>
                <input
                  id="upd-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Added live filter pipeline and fixed memory leak"
                  className="mt-1.5 w-full rounded-md border border-slate-600/40 bg-[#0b1326] px-3.5 py-2.5 text-sm text-white placeholder-[#64748b] focus:border-[#38bdf8] focus:outline-none"
                  autoFocus
                />
              </div>

              <div>
                <label htmlFor="upd-features" className="block text-xs font-medium text-[#cbd5e1]">
                  New Features (become satellites)
                </label>
                <textarea
                  id="upd-features"
                  rows={2}
                  value={featuresText}
                  onChange={(e) => setFeaturesText(e.target.value)}
                  placeholder="Comma or newline separated"
                  className="mt-1.5 w-full rounded-md border border-slate-600/40 bg-[#0b1326] px-3 py-2 text-xs text-white placeholder-[#64748b] focus:border-[#38bdf8] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="upd-fixes" className="block text-xs font-medium text-[#cbd5e1]">
                  Bug Fixes
                </label>
                <textarea
                  id="upd-fixes"
                  rows={2}
                  value={bugFixesText}
                  onChange={(e) => setBugFixesText(e.target.value)}
                  placeholder="Comma or newline separated"
                  className="mt-1.5 w-full rounded-md border border-slate-600/40 bg-[#0b1326] px-3 py-2 text-xs text-white placeholder-[#64748b] focus:border-[#38bdf8] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="upd-tech" className="block text-xs font-medium text-[#cbd5e1]">
                  Technology Changes (adds to stack)
                </label>
                <input
                  id="upd-tech"
                  type="text"
                  value={techChangesText}
                  onChange={(e) => setTechChangesText(e.target.value)}
                  placeholder="e.g. WebGPU, DuckDB"
                  className="mt-1.5 w-full rounded-md border border-slate-600/40 bg-[#0b1326] px-3 py-2 text-xs text-white placeholder-[#64748b] focus:border-[#38bdf8] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="upd-milestones" className="block text-xs font-medium text-[#cbd5e1]">
                  New Milestones (golden beacons)
                </label>
                <input
                  id="upd-milestones"
                  type="text"
                  value={milestonesText}
                  onChange={(e) => setMilestonesText(e.target.value)}
                  placeholder="e.g. v2.0 local release"
                  className="mt-1.5 w-full rounded-md border border-slate-600/40 bg-[#0b1326] px-3 py-2 text-xs text-white placeholder-[#64748b] focus:border-[#38bdf8] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="upd-status" className="block text-xs font-medium text-[#cbd5e1]">
                  Project Status
                </label>
                <select
                  id="upd-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                  className="mt-1.5 w-full rounded-md border border-slate-600/40 bg-[#0b1326] px-3 py-2 text-sm text-white focus:border-[#38bdf8] focus:outline-none"
                >
                  {PROJECT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="upd-notes" className="block text-xs font-medium text-[#cbd5e1]">
                Update Notes
              </label>
              <textarea
                id="upd-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Context, decisions, lessons learned, or next steps..."
                className="mt-1.5 w-full rounded-md border border-slate-600/40 bg-[#0b1326] px-3.5 py-2.5 text-sm text-white placeholder-[#64748b] focus:border-[#38bdf8] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-600/20 pt-5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md px-4 py-2 text-xs font-medium text-[#9fb0c9] hover:bg-slate-800 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-md bg-[#38bdf8] px-5 py-2 text-xs font-semibold text-[#061221] transition-colors hover:bg-[#7dd3fc] disabled:opacity-60"
              >
                {isSaving ? 'Saving Update...' : 'Save to Timeline'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
