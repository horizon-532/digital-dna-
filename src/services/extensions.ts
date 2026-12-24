import { ProjectRecord } from '../types/universe';

/**
 * Future Extension Interfaces for DIGITAL DNA
 * --------------------------------------------
 * Keeps v1 strictly local-first (IndexedDB only, zero cloud or paid APIs),
 * while establishing clean contracts for future opt-in adapters on Kali Linux.
 */

export interface GitHubRepositorySnapshot {
  owner: string;
  repo: string;
  defaultBranch: string;
  stars: number;
  lastCommitIso: string;
  detectedLanguages: string[];
}

export interface GitHubIntegrationAdapter {
  id: 'github-sync';
  fetchSnapshot(repoUrl: string): Promise<GitHubRepositorySnapshot>;
  syncCommitsAsUpdates(project: ProjectRecord): Promise<ProjectRecord>;
}

export interface FolderWatchEvent {
  folderPath: string;
  changedFiles: string[];
  detectedAt: string;
}

export interface LocalFolderMonitorAdapter {
  id: 'local-folder-watcher';
  watch(folderPath: string, onChange: (event: FolderWatchEvent) => void): () => void;
}

export interface DependencyGraphEdge {
  fromProjectId: string;
  toProjectId: string;
  reason: string;
}

export interface DependencyMapperAdapter {
  id: 'dependency-mapper';
  analyzeWorkspace(projects: ProjectRecord[]): Promise<DependencyGraphEdge[]>;
}

export interface ActivityTrackerAdapter {
  id: 'activity-tracker';
  summarizeWeeklyActivity(projects: ProjectRecord[]): {
    totalUpdates: number;
    activeProjects: number;
    completedMilestones: number;
  };
}

export interface LocalAiSummaryAdapter {
  id: 'local-ai-summary';
  generateProjectSummary(project: ProjectRecord): Promise<string>;
}

export interface UniverseExtensionRegistry {
  github?: GitHubIntegrationAdapter;
  folderMonitor?: LocalFolderMonitorAdapter;
  dependencyMapper?: DependencyMapperAdapter;
  activityTracker?: ActivityTrackerAdapter;
  aiSummarizer?: LocalAiSummaryAdapter;
}

export const defaultExtensionRegistry: UniverseExtensionRegistry = {
  // All optional external integrations remain unplugged in local-first v1.
};

export interface PlannedExtensionInfo {
  title: string;
  summary: string;
  interfaceName: string;
}

export const PLANNED_EXTENSIONS: PlannedExtensionInfo[] = [
  {
    title: 'Optional GitHub Integration',
    summary: 'Sync repository commits, branches, and language metrics into planet update timelines.',
    interfaceName: 'GitHubIntegrationAdapter',
  },
  {
    title: 'Local Folder Monitoring',
    summary: 'Watch registered project directories via a lightweight local daemon on Kali Linux.',
    interfaceName: 'LocalFolderMonitorAdapter',
  },
  {
    title: 'Project Dependency Mapping',
    summary: 'Parse package manifests to detect shared libraries and direct package links automatically.',
    interfaceName: 'DependencyMapperAdapter',
  },
  {
    title: 'Development Activity Tracking',
    summary: 'Aggregate weekly focus cycles, completed milestones, and update velocity.',
    interfaceName: 'ActivityTrackerAdapter',
  },
  {
    title: 'Local AI-Assisted Summaries',
    summary: 'Plug in an offline model endpoint (such as Ollama) for milestone digests without cloud APIs.',
    interfaceName: 'LocalAiSummaryAdapter',
  },
];
