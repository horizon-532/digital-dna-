import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ProjectRecord } from '../../types/universe';
import { formatDisplayDate } from '../../utils/relations';

interface TimelineViewProps {
  projects: ProjectRecord[];
  onJumpToProject: (projectId: string) => void;
}

type TimelineFilter = 'all' | 'created' | 'updates' | 'milestones';

interface TimelineEvent {
  id: string;
  date: string;
  kind: 'created' | 'update' | 'milestone';
  projectId: string;
  projectName: string;
  planetColor: string;
  planetSecondary: string;
  title: string;
  detail: string;
}

export function TimelineView({ projects, onJumpToProject }: TimelineViewProps) {
  const [filter, setFilter] = useState<TimelineFilter>('all');

  const events = useMemo(() => {
    const list: TimelineEvent[] = [];

    for (const p of projects) {
      list.push({
        id: `create-${p.id}`,
        date: p.startDate || p.createdAt,
        kind: 'created',
        projectId: p.id,
        projectName: p.name,
        planetColor: p.planet.primaryColor,
        planetSecondary: p.planet.secondaryColor,
        title: `Planet formed: ${p.name}`,
        detail: `${p.category}${p.technologies.length ? ` · ${p.technologies.join(', ')}` : ''}`,
      });

      for (const u of p.updates) {
        list.push({
          id: `upd-${u.id}`,
          date: u.date,
          kind: 'update',
          projectId: p.id,
          projectName: p.name,
          planetColor: p.planet.primaryColor,
          planetSecondary: p.planet.secondaryColor,
          title: u.title,
          detail: u.notes || [
            u.newFeatures.length ? `Features: ${u.newFeatures.join(', ')}` : '',
            u.bugFixes.length ? `Fixes: ${u.bugFixes.join(', ')}` : '',
          ].filter(Boolean).join(' · '),
        });
      }

      for (const s of p.satellites) {
        if (s.kind === 'milestone') {
          list.push({
            id: `ms-${s.id}`,
            date: s.createdAt,
            kind: 'milestone',
            projectId: p.id,
            projectName: p.name,
            planetColor: p.planet.primaryColor,
            planetSecondary: p.planet.secondaryColor,
            title: `Milestone: ${s.name}`,
            detail: s.description || (s.completed ? 'Completed' : 'In progress'),
          });
        }
      }
    }

    return list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }, [projects]);

  const filtered = useMemo(() => {
    if (filter === 'all') return events;
    if (filter === 'created') return events.filter((e) => e.kind === 'created');
    if (filter === 'updates') return events.filter((e) => e.kind === 'update');
    return events.filter((e) => e.kind === 'milestone');
  }, [events, filter]);

  return (
    <div className="pointer-events-auto fixed inset-0 top-14 z-20 flex justify-center overflow-hidden bg-[#040711]/94">
      <div className="space-scroll h-full w-full max-w-[920px] overflow-y-auto px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-600/25 pb-6">
          <div>
            <h1 className="font-display text-2xl font-semibold text-white">
              Development Timeline
            </h1>
            <p className="mt-1 text-sm text-[#9fb0c9]">
              Chronological memory of every planet, milestone, and update recorded in your universe.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-md border border-slate-700/50 bg-[#081022] p-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'created', label: 'Planets' },
                { id: 'updates', label: 'Updates' },
                { id: 'milestones', label: 'Milestones' },
              ] as { id: TimelineFilter; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter === item.id
                    ? 'bg-[#172544] text-white'
                    : 'text-[#9fb0c9] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="py-16 text-center text-sm text-[#9fb0c9]">
            No timeline events match this filter yet.
          </p>
        ) : (
          <ol className="divide-y divide-slate-700/35">
            {filtered.map((event) => (
              <li key={event.id} className="py-5">
                <button
                  type="button"
                  onClick={() => onJumpToProject(event.projectId)}
                  className="group flex w-full items-start justify-between gap-6 text-left"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <span
                      className="mt-1 h-4 w-4 shrink-0 rounded-full border border-white/20"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, ${event.planetSecondary}, ${event.planetColor} 72%, #020617 100%)`,
                      }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="font-mono-tabular text-[11px] text-[#6c7f9e]">
                        {formatDisplayDate(event.date)} · {event.projectName} ·{' '}
                        <span className="capitalize">
                          {event.kind === 'created' ? 'New planet' : event.kind}
                        </span>
                      </p>
                      <h3 className="font-display mt-1 text-base font-medium text-white group-hover:text-[#7dd3fc]">
                        {event.title}
                      </h3>
                      {event.detail && (
                        <p className="mt-1 text-sm leading-relaxed text-[#9fb0c9]">
                          {event.detail}
                        </p>
                      )}
                    </div>
                  </div>
                  <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#6c7f9e] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#7dd3fc]" />
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
