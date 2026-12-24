export type ProjectStatus =
  | 'Active'
  | 'Planning'
  | 'Paused'
  | 'Completed'
  | 'Archived';

export type ProjectCategory =
  | 'Web Application'
  | 'Systems & CLI'
  | 'Security & Networking'
  | 'AI & Data'
  | 'Mobile App'
  | 'Hardware & IoT'
  | 'Library & Tool'
  | 'Creative & 3D'
  | 'Research';

export type PlanetArchetype =
  | 'oceanic'
  | 'terrestrial'
  | 'gas-giant'
  | 'ice-world'
  | 'arid'
  | 'volcanic'
  | 'nebula-blue'
  | 'ringed-amber';

export type SatelliteKind = 'feature' | 'module' | 'milestone' | 'update';

export interface ProjectSatellite {
  id: string;
  name: string;
  kind: SatelliteKind;
  description?: string;
  completed: boolean;
  createdAt: string;
}

export interface ProjectUpdateEntry {
  id: string;
  date: string;
  title: string;
  newFeatures: string[];
  bugFixes: string[];
  techChanges: string[];
  milestones: string[];
  statusBefore: ProjectStatus;
  statusAfter: ProjectStatus;
  notes: string;
}

export interface PlanetAppearance {
  archetype: PlanetArchetype;
  primaryColor: string;
  secondaryColor: string;
  atmosphereColor: string;
  hasRings: boolean;
  ringColor: string;
  radius: number;
  orbitRadius: number;
  orbitSpeed: number;
  orbitInclination: number;
  axialTilt: number;
  initialAngle: number;
  textureSeed: number;
}

export interface ProjectRecord {
  id: string;
  name: string;
  description: string;
  category: ProjectCategory;
  technologies: string[];
  folderLocation: string;
  startDate: string;
  status: ProjectStatus;
  satellites: ProjectSatellite[];
  updates: ProjectUpdateEntry[];
  relatedProjectIds: string[];
  planet: PlanetAppearance;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

export interface ProjectConnection {
  id: string;
  sourceId: string;
  targetId: string;
  sharedTechnologies: string[];
  isManual: boolean;
  strength: number;
}

export interface UniversePreferences {
  showGreetingOnLaunch: boolean;
  showOrbits: boolean;
  showConnections: boolean;
  showLabels: boolean;
  orbitSpeedMultiplier: number;
  isPaused: boolean;
}

export interface UniverseBackupFile {
  format: 'digital-dna-universe';
  version: number;
  exportedAt: string;
  owner: string;
  projects: ProjectRecord[];
}

export interface CreateProjectInput {
  name: string;
  description: string;
  category: ProjectCategory;
  technologies: string[];
  folderLocation: string;
  startDate: string;
  status: ProjectStatus;
  initialMilestones?: string[];
  initialFeatures?: string[];
  manualRelatedIds?: string[];
}

export interface RecordUpdateInput {
  projectId: string;
  title: string;
  newFeatures: string[];
  bugFixes: string[];
  techChanges: string[];
  milestones: string[];
  status: ProjectStatus;
  notes: string;
}

export type ActiveOverlayView = 'universe' | 'timeline' | 'archive' | 'guide';
