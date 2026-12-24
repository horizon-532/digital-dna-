import { buildSeedUniverse } from '../data/seedUniverse';
import {
  ProjectRecord,
  UniverseBackupFile,
  UniversePreferences,
} from '../types/universe';

const DB_NAME = 'digital-dna-universe-db';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_META = 'meta';
const PREFERENCES_KEY = 'preferences';
const SEEDED_KEY = 'initialized';

export const DEFAULT_PREFERENCES: UniversePreferences = {
  showGreetingOnLaunch: true,
  showOrbits: true,
  showConnections: true,
  showLabels: true,
  orbitSpeedMultiplier: 1,
  isPaused: false,
};

let dbPromise: Promise<IDBDatabase> | null = null;

function openUniverseDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is unavailable in this browser context.'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        const store = db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
        store.createIndex('status', 'status', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('Failed to open IndexedDB.'));
    };
  });

  return dbPromise;
}

function getMeta<T>(key: string): Promise<T | undefined> {
  return openUniverseDb().then(
    (db) =>
      new Promise<T | undefined>((resolve, reject) => {
        const tx = db.transaction(STORE_META, 'readonly');
        const store = tx.objectStore(STORE_META);
        const req = store.get(key);
        req.onsuccess = () => resolve(req.result?.value as T | undefined);
        req.onerror = () => reject(req.error);
      })
  );
}

function setMeta<T>(key: string, value: T): Promise<void> {
  return openUniverseDb().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_META, 'readwrite');
        const store = tx.objectStore(STORE_META);
        const req = store.put({ key, value });
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      })
  );
}

export async function loadUniverseProjects(): Promise<ProjectRecord[]> {
  const db = await openUniverseDb();
  const initialized = await getMeta<boolean>(SEEDED_KEY);

  const projects = await new Promise<ProjectRecord[]>((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readonly');
    const store = tx.objectStore(STORE_PROJECTS);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as ProjectRecord[]) || []);
    req.onerror = () => reject(req.error);
  });

  if (!initialized && projects.length === 0) {
    const seeded = buildSeedUniverse();
    await saveManyProjects(seeded);
    await setMeta(SEEDED_KEY, true);
    return seeded;
  }

  return projects.sort((a, b) => a.planet.orbitRadius - b.planet.orbitRadius);
}

export async function saveProject(project: ProjectRecord): Promise<void> {
  const db = await openUniverseDb();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    tx.objectStore(STORE_PROJECTS).put(project);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveManyProjects(projects: ProjectRecord[]): Promise<void> {
  const db = await openUniverseDb();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    const store = tx.objectStore(STORE_PROJECTS);
    for (const p of projects) {
      store.put(p);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteProjectById(projectId: string): Promise<void> {
  const db = await openUniverseDb();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    tx.objectStore(STORE_PROJECTS).delete(projectId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllProjects(): Promise<void> {
  const db = await openUniverseDb();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    tx.objectStore(STORE_PROJECTS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function restoreSampleUniverse(): Promise<ProjectRecord[]> {
  const seeded = buildSeedUniverse();
  await clearAllProjects();
  await saveManyProjects(seeded);
  await setMeta(SEEDED_KEY, true);
  return seeded;
}

export async function loadPreferences(): Promise<UniversePreferences> {
  try {
    const stored = await getMeta<Partial<UniversePreferences>>(PREFERENCES_KEY);
    return { ...DEFAULT_PREFERENCES, ...(stored || {}) };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export async function savePreferences(prefs: UniversePreferences): Promise<void> {
  await setMeta(PREFERENCES_KEY, prefs);
}

export function createBackupPayload(projects: ProjectRecord[]): UniverseBackupFile {
  return {
    format: 'digital-dna-universe',
    version: 1,
    exportedAt: new Date().toISOString(),
    owner: 'Inder',
    projects,
  };
}

export function downloadBackupJson(projects: ProjectRecord[]): void {
  const payload = createBackupPayload(projects);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `digital-dna-backup-${stamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function validateBackupJson(rawText: string): ProjectRecord[] {
  const parsed: unknown = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup file must be a JSON object.');
  }

  const candidate = parsed as Partial<UniverseBackupFile>;
  if (!Array.isArray(candidate.projects)) {
    throw new Error('Backup file does not contain a valid "projects" array.');
  }

  for (const item of candidate.projects) {
    if (
      !item ||
      typeof item !== 'object' ||
      typeof item.id !== 'string' ||
      typeof item.name !== 'string' ||
      !Array.isArray(item.technologies) ||
      !item.planet
    ) {
      throw new Error('One or more project entries in the backup are malformed.');
    }
  }

  return candidate.projects;
}
