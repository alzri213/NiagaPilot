import type { WorkspaceState } from '../types/domain.js';

export interface StateRepository {
  readonly driverName: 'file' | 'memory' | 'upstash';
  readonly persistenceWarning?: string;
  getState(): Promise<WorkspaceState>;
  saveState(state: WorkspaceState): Promise<void>;
  updateState<T>(updater: (draft: WorkspaceState) => Promise<T> | T): Promise<T>;
}
