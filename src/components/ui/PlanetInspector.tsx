import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  FolderOpen,
  Link2,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  ProjectConnection,
  ProjectRecord,
  ProjectSatellite,
  SatelliteKind,
} from '../../types/universe';
import {
  formatDisplayDate,
  getSatelliteColor,
  getStatusAccent,
} from '../../utils/relations';

interface PlanetInspectorProps {
  project: ProjectRecord;
  allProjects: ProjectRecord[];
  connections: ProjectConnection[];
  onClose: () => void;
  onSelectProject: (projectId: string) => void;
  onOpenUpdateModal: (projectId: string) => void;
  onAddSatellite: (
    projectId: string,
    satellite: { name: string; kind: SatelliteKind; description: string }
  ) => Promise<void>;
  onToggleSatellite: (projectId: string, satelliteId: string) => Promise<void>;
  onDeleteSatellite: (projectId: string, satelliteId: string) => Promise<void>;
  onToggleManualConnection: (sourceId: string, targetId: string) => Promise<void>;
  onDeleteProject: (projectId: string) => Promise<void>;
}

type InspectorTab = 'overview' | 'satellites' | 'timeline' | 'connections';

export function PlanetInspector({
  project,
  allProjects,
  connections,
  onClose,
  onSelectProject,
  onOpenUpdateModal,
  onAddSatellite,
  onToggleSatellite,
  onDeleteSatellite,
  onToggleManualConnection,
  onDeleteProject,
}: PlanetInspectorProps) {
  const [tab, setTab] = useState<InspectorTab>('overview');
  const [copiedPath, setCopiedPath] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [newSatName, setNewSatName] = useState('');
  const [newSatKind, setNewSatKind] = useState<SatelliteKind>('feature');
  const [newSatDesc, setNewSatDesc] = useState('');
  const [showAddSat, setShowAddSat] = useState(false);

  const accent = getStatusAccent(project.status);

  const relatedConnections = useMemo(() => {
    return connections
      .filter((c) => c.sourceId === project.id || c.targetId === project.id)
      .map((c) => {
        const otherId = c.sourceId === project.id ? c.targetId : c.sourceId;
        const other = allProjects.find((p) => p.id === otherId);
        return other ? { connection: c, project: other } : null;
      })
      .filter((entry): entry is { connection: ProjectConnection; project: ProjectRecord } =>
        Boolean(entry)
      );
  }, [connections, project.id, allProjects]);

  const unlinkedProjects = useMemo(() => {
    const connectedIds = new Set(relatedConnections.map((r) => r.project.id));
    return allProjects.filter((p) => p.id !== project.id && !connectedIds.has(p.id));
  }, [allProjects, project.id, relatedConnections]);

  const milestonesCount = project.satellites.filter((s) => s.kind === 'milestone').length;

  async function handleCopyPath() {
    try {
      await navigator.clipboard.writeText(project.folderLocation);
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1800);
    } catch {
      setCopiedPath(false);
    }
  }

  async function handleAddSatSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newSatName.trim()) return;
    await onAddSatellite(project.id, {
      name: newSatName.trim(),
      kind: newSatKind,
      description: newSatDesc.trim(),
    });
    setNewSatName('');
    setNewSatDesc('');
    setShowAddSat(false);
  }

  return (
    <aside
      className="animate-slide-right pointer-events-auto fixed top-16 right-5 bottom-24 z-20 flex w-[min(390px,92vw)] flex-col overflow-hidden rounded-lg border border-slate-500/25 bg-[#070d1c]/95 shadow-2xl"
      aria-label={`${project.name} details`}
    >
      {/* Header */}
      <div className="border-b border-slate-600/20 px-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="h-8 w-8 shrink-0 rounded-full border border-white/20"
              style={{
                background: `radial-gradient(circle at 30% 30%, ${project.planet.secondaryColor}, ${project.planet.primaryColor} 70%, #020617 100%)`,
              }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="font-display truncate text-lg font-semibold text-white">
                {project.name}
              </h2>
              <p className="mt-0.5 text-xs text-[#9fb0c9]">
                {project.category} ·{' '}
                <span className={accent.text}>
                  {accent.symbol} {project.status}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#9fb0c9] transition-colors hover:bg-slate-800 hover:text-white"
            aria-label="Close inspector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="mt-4 flex items-center gap-4 border-b border-slate-700/35 text-xs">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'satellites', label: `Satellites (${project.satellites.length})` },
              { id: 'timeline', label: `History (${project.updates.length})` },
              { id: 'connections', label: `Links (${relatedConnections.length})` },
            ] as { id: InspectorTab; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`shrink-0 whitespace-nowrap border-b-2 pb-2 font-medium transition-colors ${
                tab === item.id
                  ? 'border-[#38bdf8] text-white'
                  : 'border-transparent text-[#9fb0c9] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable body */}
      <div className="space-scroll flex-1 overflow-y-auto px-5 py-5">
        {tab === 'overview' && (
          <div className="space-y-5">
            <p className="text-sm leading-relaxed text-[#c9d6e8]">
              {project.description}
            </p>

            {/* Key unboxed metadata list */}
            <dl className="divide-y divide-slate-700/35 border-y border-slate-700/35 text-xs">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#6c7f9e]">Started</dt>
                <dd className="font-mono-tabular text-[#e6edf7]">
                  {formatDisplayDate(project.startDate)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#6c7f9e]">Last Updated</dt>
                <dd className="font-mono-tabular text-[#e6edf7]">
                  {formatDisplayDate(project.updatedAt)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#6c7f9e]">Orbit Distance</dt>
                <dd className="font-mono-tabular text-[#e6edf7]">
                  {project.planet.orbitRadius.toFixed(1)} AU
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#6c7f9e]">Satellites / Milestones</dt>
                <dd className="font-mono-tabular text-[#e6edf7]">
                  {project.satellites.length} · {milestonesCount}
                </dd>
              </div>
            </dl>

            {/* Folder location */}
            <div>
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#9fb0c9]">
                <FolderOpen className="h-3.5 w-3.5" />
                <span>Folder Location</span>
              </p>
              <div className="mt-1.5 flex items-center justify-between gap-2 rounded-md border border-slate-700/45 bg-[#0b1326] px-3 py-2">
                <code className="font-mono-tabular truncate text-[11px] text-[#e6edf7]">
                  {project.folderLocation}
                </code>
                <button
                  type="button"
                  onClick={handleCopyPath}
                  className="shrink-0 text-[#9fb0c9] transition-colors hover:text-white"
                  title="Copy path"
                  aria-label="Copy folder path"
                >
                  {copiedPath ? (
                    <Check className="h-3.5 w-3.5 text-[#86efac]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Technology stack — clean inline text */}
            <div>
              <p className="text-xs font-medium text-[#9fb0c9]">Technology Stack</p>
              {project.technologies.length === 0 ? (
                <p className="mt-1.5 text-xs text-[#6c7f9e]">No technologies listed.</p>
              ) : (
                <p className="mt-1.5 text-sm leading-relaxed text-[#e6edf7]">
                  {project.technologies.join(' · ')}
                </p>
              )}
            </div>

            {project.isSample && (
              <p className="border-t border-slate-700/35 pt-3 text-[11px] text-[#6c7f9e]">
                Sample starter planet. You can update it, delete it, or manage all data inside Archive.
              </p>
            )}
          </div>
        )}

        {tab === 'satellites' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#9fb0c9]">
                Orbiting features, modules &amp; milestones
              </p>
              <button
                type="button"
                onClick={() => setShowAddSat((prev) => !prev)}
                className="flex items-center gap-1 rounded-md border border-slate-600/40 bg-[#0d1529] px-2.5 py-1 text-xs font-medium text-[#e6edf7] hover:border-[#38bdf8]/60"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            {showAddSat && (
              <form
                onSubmit={handleAddSatSubmit}
                className="space-y-3 rounded-md border border-slate-600/35 bg-[#0b1326] p-3.5"
              >
                <input
                  type="text"
                  value={newSatName}
                  onChange={(e) => setNewSatName(e.target.value)}
                  placeholder="Satellite name (e.g. Offline Search)"
                  className="w-full rounded border border-slate-700 bg-[#070d1c] px-2.5 py-1.5 text-xs text-white placeholder-[#64748b] focus:border-[#38bdf8] focus:outline-none"
                  autoFocus
                />
                <select
                  value={newSatKind}
                  onChange={(e) => setNewSatKind(e.target.value as SatelliteKind)}
                  className="w-full rounded border border-slate-700 bg-[#070d1c] px-2.5 py-1.5 text-xs text-white focus:border-[#38bdf8] focus:outline-none"
                >
                  <option value="feature">Feature (probe)</option>
                  <option value="module">Module (moonlet)</option>
                  <option value="milestone">Milestone (gold beacon)</option>
                  <option value="update">Update (marker)</option>
                </select>
                <input
                  type="text"
                  value={newSatDesc}
                  onChange={(e) => setNewSatDesc(e.target.value)}
                  placeholder="Short note (optional)"
                  className="w-full rounded border border-slate-700 bg-[#070d1c] px-2.5 py-1.5 text-xs text-white placeholder-[#64748b] focus:border-[#38bdf8] focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddSat(false)}
                    className="px-2.5 py-1 text-xs text-[#9fb0c9] hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded bg-[#38bdf8] px-3 py-1 text-xs font-semibold text-[#061221]"
                  >
                    Launch
                  </button>
                </div>
              </form>
            )}

            {project.satellites.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#6c7f9e]">
                No satellites orbiting this planet yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-700/35">
                {project.satellites.map((sat: ProjectSatellite) => (
                  <li key={sat.id} className="flex items-start justify-between gap-3 py-3">
                    <button
                      type="button"
                      onClick={() => onToggleSatellite(project.id, sat.id)}
                      className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                      title="Toggle completion"
                    >
                      <span
                        className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: sat.completed
                            ? getSatelliteColor(sat.kind)
                            : 'transparent',
                          border: `1.5px solid ${getSatelliteColor(sat.kind)}`,
                        }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium ${
                            sat.completed ? 'text-white' : 'text-[#9fb0c9]'
                          }`}
                        >
                          {sat.name}
                        </p>
                        <p className="mt-0.5 text-[11px] capitalize text-[#6c7f9e]">
                          {sat.kind} · {sat.completed ? 'Completed' : 'In progress'} ·{' '}
                          {formatDisplayDate(sat.createdAt)}
                        </p>
                        {sat.description && (
                          <p className="mt-1 text-xs text-[#9fb0c9]">{sat.description}</p>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSatellite(project.id, sat.id)}
                      className="shrink-0 p-1 text-[#6c7f9e] hover:text-rose-300"
                      aria-label={`Remove ${sat.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === 'timeline' && (
          <div className="space-y-4">
            {project.updates.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#6c7f9e]">
                No updates recorded yet. Click Record Update below to log your progress.
              </p>
            ) : (
              <ol className="divide-y divide-slate-700/35">
                {project.updates.map((upd) => (
                  <li key={upd.id} className="py-3.5 first:pt-0">
                    <p className="font-mono-tabular text-[11px] text-[#6c7f9e]">
                      {formatDisplayDate(upd.date)}
                      {upd.statusBefore !== upd.statusAfter &&
                        ` · ${upd.statusBefore} → ${upd.statusAfter}`}
                    </p>
                    <p className="mt-1 text-sm font-medium text-white">{upd.title}</p>
                    {upd.notes && (
                      <p className="mt-1 text-xs leading-relaxed text-[#9fb0c9]">
                        {upd.notes}
                      </p>
                    )}
                    {upd.newFeatures.length > 0 && (
                      <p className="mt-2 text-[11px] text-[#7dd3fc]">
                        Features: {upd.newFeatures.join(', ')}
                      </p>
                    )}
                    {upd.milestones.length > 0 && (
                      <p className="mt-1 text-[11px] text-[#fcd34d]">
                        Milestones: {upd.milestones.join(', ')}
                      </p>
                    )}
                    {upd.bugFixes.length > 0 && (
                      <p className="mt-1 text-[11px] text-[#cbd5e1]">
                        Fixes: {upd.bugFixes.join(', ')}
                      </p>
                    )}
                    {upd.techChanges.length > 0 && (
                      <p className="mt-1 text-[11px] text-[#c4b5fd]">
                        Tech: {upd.techChanges.join(', ')}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {tab === 'connections' && (
          <div className="space-y-5">
            {relatedConnections.length === 0 ? (
              <p className="py-4 text-xs text-[#9fb0c9]">
                No connected planets yet. Share technologies or link another project manually below.
              </p>
            ) : (
              <ul className="divide-y divide-slate-700/35">
                {relatedConnections.map(({ connection, project: other }) => (
                  <li key={connection.id} className="flex items-start justify-between gap-3 py-3 first:pt-0">
                    <button
                      type="button"
                      onClick={() => onSelectProject(other.id)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left group"
                    >
                      <span
                        className="h-5 w-5 shrink-0 rounded-full border border-white/15"
                        style={{
                          background: `radial-gradient(circle at 30% 30%, ${other.planet.secondaryColor}, ${other.planet.primaryColor} 72%, #020617 100%)`,
                        }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white group-hover:text-[#7dd3fc]">
                          {other.name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[#9fb0c9]">
                          {connection.sharedTechnologies.length > 0
                            ? `Shared: ${connection.sharedTechnologies.join(', ')}`
                            : 'Manual relationship'}
                        </p>
                      </div>
                    </button>
                    {connection.isManual && (
                      <button
                        type="button"
                        onClick={() => onToggleManualConnection(project.id, other.id)}
                        className="shrink-0 text-[11px] text-[#6c7f9e] hover:text-rose-300"
                        title="Remove manual link"
                      >
                        Unlink
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {unlinkedProjects.length > 0 && (
              <div className="border-t border-slate-700/35 pt-4">
                <p className="flex items-center gap-1.5 text-xs font-medium text-[#9fb0c9]">
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Link another project</span>
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {unlinkedProjects.map((other) => (
                    <button
                      key={other.id}
                      type="button"
                      onClick={() => onToggleManualConnection(project.id, other.id)}
                      className="rounded border border-slate-700/60 bg-[#0b1326] px-2.5 py-1 text-[11px] text-[#cbd5e1] transition-colors hover:border-[#818cf8] hover:text-white"
                    >
                      + {other.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="border-t border-slate-600/20 bg-[#060b16] px-5 py-3.5">
        {!confirmDelete ? (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onOpenUpdateModal(project.id)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[#38bdf8] px-3.5 py-2 text-xs font-semibold text-[#061221] transition-colors hover:bg-[#7dd3fc]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Record Update</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="rounded-md border border-slate-700/60 px-3 py-2 text-xs text-[#9fb0c9] transition-colors hover:border-rose-500/50 hover:text-rose-300"
              title="Delete project"
              aria-label="Delete project"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-rose-200">Delete planet?</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2.5 py-1 text-xs text-[#9fb0c9] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onDeleteProject(project.id)}
                className="rounded bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Confirm
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
