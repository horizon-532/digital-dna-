import { useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import {
  CreateProjectInput,
  ProjectCategory,
  ProjectRecord,
  ProjectStatus,
} from '../../types/universe';
import {
  CATEGORY_PRESETS,
  COMMON_TECH_SUGGESTIONS,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  parseListInput,
} from '../../utils/relations';

interface NewProjectModalProps {
  existingProjects: ProjectRecord[];
  onClose: () => void;
  onCreate: (input: CreateProjectInput) => Promise<void>;
}

export function NewProjectModal({
  existingProjects,
  onClose,
  onCreate,
}: NewProjectModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('Web Application');
  const [techInput, setTechInput] = useState('');
  const [technologies, setTechnologies] = useState<string[]>([]);
  const [folderLocation, setFolderLocation] = useState('~/projects/');
  const [startDate, setStartDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState<ProjectStatus>('Active');
  const [featuresText, setFeaturesText] = useState('');
  const [milestonesText, setMilestonesText] = useState('');
  const [manualRelatedIds, setManualRelatedIds] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const preset = CATEGORY_PRESETS[category];

  const matchingTechProjects = useMemo(() => {
    if (technologies.length === 0) return [];
    const lowerSet = new Set(technologies.map((t) => t.toLowerCase()));
    return existingProjects.filter((p) =>
      p.technologies.some((t) => lowerSet.has(t.toLowerCase()))
    );
  }, [existingProjects, technologies]);

  function addTech(raw: string) {
    const cleaned = parseListInput(raw);
    if (cleaned.length === 0) return;
    setTechnologies((prev) => {
      const existingLower = new Set(prev.map((t) => t.toLowerCase()));
      const merged = [...prev];
      for (const t of cleaned) {
        if (!existingLower.has(t.toLowerCase())) {
          merged.push(t);
          existingLower.add(t.toLowerCase());
        }
      }
      return merged;
    });
    setTechInput('');
  }

  function removeTech(target: string) {
    setTechnologies((prev) => prev.filter((t) => t !== target));
  }

  function toggleManualRelated(id: string) {
    setManualRelatedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter a project name.');
      return;
    }

    const pendingTech = parseListInput(techInput);
    const finalTechs = Array.from(new Set([...technologies, ...pendingTech]));

    setIsSaving(true);
    setError('');
    try {
      await onCreate({
        name: trimmedName,
        description: description.trim() || 'No description recorded yet.',
        category,
        technologies: finalTechs,
        folderLocation: folderLocation.trim() || '~/projects/' + trimmedName.toLowerCase().replace(/\s+/g, '-'),
        startDate,
        status,
        initialFeatures: parseListInput(featuresText),
        initialMilestones: parseListInput(milestonesText),
        manualRelatedIds,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save project.');
      setIsSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03060f]/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-project-title"
    >
      <div className="space-scroll animate-fade-up max-h-[90vh] w-full max-w-[680px] overflow-y-auto rounded-lg border border-slate-500/25 bg-[#070d1c]/98 p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-slate-600/20 pb-4">
          <div className="flex items-center gap-3.5">
            <div
              className="h-9 w-9 shrink-0 rounded-full border border-white/15"
              style={{
                background: `radial-gradient(circle at 32% 30%, ${preset.secondaryColor}, ${preset.primaryColor} 68%, #020617 100%)`,
              }}
              aria-hidden="true"
            />
            <div>
              <h2
                id="new-project-title"
                className="font-display text-xl font-semibold text-white"
              >
                Create New Planet
              </h2>
              <p className="text-xs text-[#9fb0c9]">
                Saved permanently in IndexedDB · Expands your solar system immediately
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#9fb0c9] transition-colors hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {error && (
            <div className="rounded-md border border-rose-500/40 bg-rose-950/35 px-3.5 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="proj-name" className="block text-xs font-medium text-[#cbd5e1]">
                Project Name *
              </label>
              <input
                id="proj-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (folderLocation === '~/projects/' || folderLocation.startsWith('~/projects/')) {
                    const slug = e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/^-|-$/g, '');
                    setFolderLocation(`~/projects/${slug}`);
                  }
                }}
                placeholder="e.g. Sentinel Mesh"
                className="mt-1.5 w-full rounded-md border border-slate-600/40 bg-[#0b1326] px-3.5 py-2.5 text-sm text-white placeholder-[#64748b] focus:border-[#38bdf8] focus:outline-none"
                autoFocus
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="proj-desc" className="block text-xs font-medium text-[#cbd5e1]">
                Description
              </label>
              <textarea
                id="proj-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What problem does this project solve?"
                className="mt-1.5 w-full rounded-md border border-slate-600/40 bg-[#0b1326] px-3.5 py-2.5 text-sm text-white placeholder-[#64748b] focus:border-[#38bdf8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="proj-cat" className="block text-xs font-medium text-[#cbd5e1]">
                Category (shapes planet)
              </label>
              <select
                id="proj-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ProjectCategory)}
                className="mt-1.5 w-full rounded-md border border-slate-600/40 bg-[#0b1326] px-3.5 py-2.5 text-sm text-white focus:border-[#38bdf8] focus:outline-none"
              >
                {PROJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="proj-status" className="block text-xs font-medium text-[#cbd5e1]">
                Current Status
              </label>
              <select
                id="proj-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="mt-1.5 w-full rounded-md border border-slate-600/40 bg-[#0b1326] px-3.5 py-2.5 text-sm text-white focus:border-[#38bdf8] focus:outline-none"
              >
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="proj-folder" className="block text-xs font-medium text-[#cbd5e1]">
                Project Folder Location
              </label>
              <input
                id="proj-folder"
                type="text"
                value={folderLocation}
                onChange={(e) => setFolderLocation(e.target.value)}
                placeholder="~/projects/my-app"
                className="font-mono-tabular mt-1.5 w-full rounded-md border border-slate-600/40 bg-[#0b1326] px-3.5 py-2.5 text-xs text-white placeholder-[#64748b] focus:border-[#38bdf8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="proj-date" className="block text-xs font-medium text-[#cbd5e1]">
                Start Date
              </label>
              <input
                id="proj-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="font-mono-tabular mt-1.5 w-full rounded-md border border-slate-600/40 bg-[#0b1326] px-3.5 py-2.5 text-xs text-white focus:border-[#38bdf8] focus:outline-none"
              />
            </div>
          </div>

          {/* Technologies used */}
          <div>
            <label htmlFor="proj-tech" className="block text-xs font-medium text-[#cbd5e1]">
              Technologies Used
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="proj-tech"
                type="text"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault();
                    addTech(techInput);
                  }
                }}
                placeholder="Type technology and press Enter (e.g. Rust, Python)"
                className="flex-1 rounded-md border border-slate-600/40 bg-[#0b1326] px-3.5 py-2 text-sm text-white placeholder-[#64748b] focus:border-[#38bdf8] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => addTech(techInput)}
                className="flex items-center gap-1 rounded-md border border-slate-500/40 bg-[#101a32] px-3 py-2 text-xs font-medium text-[#e6edf7] hover:border-[#38bdf8]/60"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            {technologies.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#7dd3fc]">
                {technologies.map((tech) => (
                  <span key={tech} className="inline-flex items-center gap-1">
                    <span>{tech}</span>
                    <button
                      type="button"
                      onClick={() => removeTech(tech)}
                      className="text-[#6c7f9e] hover:text-white"
                      aria-label={`Remove ${tech}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {COMMON_TECH_SUGGESTIONS.filter(
                (t) => !technologies.some((sel) => sel.toLowerCase() === t.toLowerCase())
              )
                .slice(0, 10)
                .map((tech) => (
                  <button
                    key={tech}
                    type="button"
                    onClick={() => addTech(tech)}
                    className="rounded border border-slate-700/60 bg-[#0b1326] px-2 py-1 text-[11px] text-[#9fb0c9] transition-colors hover:border-[#38bdf8]/60 hover:text-white"
                  >
                    + {tech}
                  </button>
                ))}
            </div>

            {matchingTechProjects.length > 0 && (
              <p className="mt-2.5 text-xs text-[#9fb0c9]">
                Auto-connects to:{' '}
                <span className="text-[#e6edf7]">
                  {matchingTechProjects.map((p) => p.name).join(' · ')}
                </span>
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="proj-features" className="block text-xs font-medium text-[#cbd5e1]">
                Initial Features / Modules (optional)
              </label>
              <input
                id="proj-features"
                type="text"
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                placeholder="Comma-separated satellites"
                className="mt-1.5 w-full rounded-md border border-slate-600/40 bg-[#0b1326] px-3.5 py-2 text-xs text-white placeholder-[#64748b] focus:border-[#38bdf8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="proj-milestones" className="block text-xs font-medium text-[#cbd5e1]">
                Initial Milestones (optional)
              </label>
              <input
                id="proj-milestones"
                type="text"
                value={milestonesText}
                onChange={(e) => setMilestonesText(e.target.value)}
                placeholder="e.g. MVP release, Local tests"
                className="mt-1.5 w-full rounded-md border border-slate-600/40 bg-[#0b1326] px-3.5 py-2 text-xs text-white placeholder-[#64748b] focus:border-[#38bdf8] focus:outline-none"
              />
            </div>
          </div>

          {existingProjects.length > 0 && (
            <div>
              <p className="text-xs font-medium text-[#cbd5e1]">
                Manual Project Connections (optional)
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {existingProjects.map((proj) => {
                  const selected = manualRelatedIds.includes(proj.id);
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => toggleManualRelated(proj.id)}
                      className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                        selected
                          ? 'border-[#818cf8] bg-[#818cf8]/20 text-white'
                          : 'border-slate-700/60 bg-[#0b1326] text-[#9fb0c9] hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      {proj.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-slate-600/20 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-4 py-2 text-xs font-medium text-[#9fb0c9] transition-colors hover:bg-slate-800 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-md bg-[#f5b942] px-5 py-2 text-xs font-semibold text-[#0a0f1d] transition-colors hover:bg-[#fcd34d] disabled:opacity-60"
            >
              {isSaving ? 'Creating Planet...' : 'Create Planet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
