import {
  PlanetAppearance,
  PlanetArchetype,
  ProjectCategory,
  ProjectConnection,
  ProjectRecord,
  ProjectStatus,
  SatelliteKind,
} from '../types/universe';

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'Web Application',
  'Systems & CLI',
  'Security & Networking',
  'AI & Data',
  'Mobile App',
  'Hardware & IoT',
  'Library & Tool',
  'Creative & 3D',
  'Research',
];

export const PROJECT_STATUSES: ProjectStatus[] = [
  'Active',
  'Planning',
  'Paused',
  'Completed',
  'Archived',
];

export const COMMON_TECH_SUGGESTIONS: string[] = [
  'TypeScript',
  'React',
  'Python',
  'Rust',
  'Go',
  'C++',
  'Node.js',
  'Three.js',
  'Linux',
  'Docker',
  'PostgreSQL',
  'SQLite',
  'IndexedDB',
  'Tailwind CSS',
  'WebGL',
  'FastAPI',
  'Bash',
  'Wireshark',
  'Next.js',
  'PyTorch',
  'WebSockets',
  'Git',
];

interface ArchetypePreset {
  archetype: PlanetArchetype;
  primaryColor: string;
  secondaryColor: string;
  atmosphereColor: string;
  ringColor: string;
  ringChance: number;
}

export const CATEGORY_PRESETS: Record<ProjectCategory, ArchetypePreset> = {
  'Web Application': {
    archetype: 'oceanic',
    primaryColor: '#2563eb',
    secondaryColor: '#38bdf8',
    atmosphereColor: '#60a5fa',
    ringColor: '#93c5fd',
    ringChance: 0.25,
  },
  'Systems & CLI': {
    archetype: 'arid',
    primaryColor: '#b47449',
    secondaryColor: '#d9a473',
    atmosphereColor: '#e2b887',
    ringColor: '#d6bc98',
    ringChance: 0.2,
  },
  'Security & Networking': {
    archetype: 'nebula-blue',
    primaryColor: '#312e81',
    secondaryColor: '#6366f1',
    atmosphereColor: '#818cf8',
    ringColor: '#a5b4fc',
    ringChance: 0.85,
  },
  'AI & Data': {
    archetype: 'gas-giant',
    primaryColor: '#5b4b8a',
    secondaryColor: '#a78bfa',
    atmosphereColor: '#c4b5fd',
    ringColor: '#94a3b8',
    ringChance: 0.65,
  },
  'Mobile App': {
    archetype: 'terrestrial',
    primaryColor: '#0f766e',
    secondaryColor: '#5eead4',
    atmosphereColor: '#38bdf8',
    ringColor: '#7dd3fc',
    ringChance: 0.15,
  },
  'Hardware & IoT': {
    archetype: 'volcanic',
    primaryColor: '#9a3412',
    secondaryColor: '#f59e0b',
    atmosphereColor: '#fb923c',
    ringColor: '#fdba74',
    ringChance: 0.3,
  },
  'Library & Tool': {
    archetype: 'ice-world',
    primaryColor: '#64748b',
    secondaryColor: '#cbd5e1',
    atmosphereColor: '#93c5fd',
    ringColor: '#cbd5e1',
    ringChance: 0.4,
  },
  'Creative & 3D': {
    archetype: 'ringed-amber',
    primaryColor: '#1d4ed8',
    secondaryColor: '#818cf8',
    atmosphereColor: '#38bdf8',
    ringColor: '#93c5fd',
    ringChance: 1.0,
  },
  Research: {
    archetype: 'ice-world',
    primaryColor: '#334155',
    secondaryColor: '#67e8f9',
    atmosphereColor: '#7dd3fc',
    ringColor: '#a5f3fc',
    ringChance: 0.5,
  },
};

export function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function generatePlanetAppearance(
  name: string,
  category: ProjectCategory,
  existingProjects: ProjectRecord[],
  techCount: number
): PlanetAppearance {
  const preset = CATEGORY_PRESETS[category];
  const seed = hashString(`${name}-${category}-${existingProjects.length}`);
  const r1 = seededRandom(seed + 1);
  const r2 = seededRandom(seed + 2);
  const r3 = seededRandom(seed + 3);

  const usedRadii = existingProjects
    .map((p) => p.planet.orbitRadius)
    .sort((a, b) => a - b);

  // Start outside the golden sun corona (~8 units) and expand smoothly with spacing >= 5.2
  let orbitRadius = 11.5;
  if (usedRadii.length > 0) {
    orbitRadius = usedRadii[usedRadii.length - 1] + 5.6 + r1 * 1.4;
  }

  // Spread starting angles along a golden-angle spiral so planets never line up
  const goldenAngle = 2.399963229728653;
  const initialAngle = (existingProjects.length * goldenAngle + r2 * 0.45) % (Math.PI * 2);

  // Subtle radius variation reflecting scope
  const radius = Number((1.05 + Math.min(techCount, 8) * 0.08 + r3 * 0.35).toFixed(2));

  // Kepler-inspired speed: inner planets orbit slightly faster
  const orbitSpeed = Number((0.18 / Math.sqrt(orbitRadius / 10)).toFixed(4));

  const hasRings = preset.ringChance >= 1 || r1 < preset.ringChance;

  return {
    archetype: preset.archetype,
    primaryColor: preset.primaryColor,
    secondaryColor: preset.secondaryColor,
    atmosphereColor: preset.atmosphereColor,
    hasRings,
    ringColor: preset.ringColor,
    radius,
    orbitRadius: Number(orbitRadius.toFixed(2)),
    orbitSpeed,
    orbitInclination: Number(((r2 - 0.5) * 0.14).toFixed(3)),
    axialTilt: Number((0.08 + r3 * 0.34).toFixed(3)),
    initialAngle: Number(initialAngle.toFixed(3)),
    textureSeed: seed % 100000,
  };
}

export function computeConnections(projects: ProjectRecord[]): ProjectConnection[] {
  const connections: ProjectConnection[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < projects.length; i++) {
    for (let j = i + 1; j < projects.length; j++) {
      const a = projects[i];
      const b = projects[j];
      const pairKey = [a.id, b.id].sort().join('::');
      if (seen.has(pairKey)) continue;

      const techsA = new Map<string, string>();
      for (const t of a.technologies) {
        techsA.set(t.trim().toLowerCase(), t.trim());
      }

      const shared: string[] = [];
      for (const t of b.technologies) {
        const key = t.trim().toLowerCase();
        if (key && techsA.has(key) && !shared.some((s) => s.toLowerCase() === key)) {
          shared.push(techsA.get(key) || t.trim());
        }
      }

      const isManual =
        a.relatedProjectIds.includes(b.id) || b.relatedProjectIds.includes(a.id);

      // Connect if manually linked or sharing at least 1 meaningful technology
      if (isManual || shared.length >= 1) {
        seen.add(pairKey);
        connections.push({
          id: pairKey,
          sourceId: a.id,
          targetId: b.id,
          sharedTechnologies: shared,
          isManual,
          strength: Math.min(1, (shared.length * 0.32) + (isManual ? 0.55 : 0)),
        });
      }
    }
  }

  return connections;
}

export function getSatelliteColor(kind: SatelliteKind): string {
  switch (kind) {
    case 'milestone':
      return '#f5b942';
    case 'feature':
      return '#38bdf8';
    case 'module':
      return '#a78bfa';
    case 'update':
    default:
      return '#94a3b8';
  }
}

export function getStatusAccent(status: ProjectStatus): {
  text: string;
  symbol: string;
  orbitTint: string;
} {
  switch (status) {
    case 'Active':
      return { text: 'text-[#67e8f9]', symbol: '●', orbitTint: '#38bdf8' };
    case 'Completed':
      return { text: 'text-[#86efac]', symbol: '◆', orbitTint: '#4ade80' };
    case 'Planning':
      return { text: 'text-[#fcd34d]', symbol: '○', orbitTint: '#f5b942' };
    case 'Paused':
      return { text: 'text-[#cbd5e1]', symbol: '‖', orbitTint: '#64748b' };
    case 'Archived':
    default:
      return { text: 'text-[#94a3b8]', symbol: '×', orbitTint: '#475569' };
  }
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return 'Unknown date';
  const parsed = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function parseListInput(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[\n,]+/)
        .map((item) => item.trim())
        .filter(Boolean)
    )
  );
}
