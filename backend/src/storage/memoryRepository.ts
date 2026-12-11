import { createSeedState } from '../data/seedData.js';
import type { WorkspaceState } from '../types/domain.js';
import type { StateRepository } from './repository.js';

export class MemoryRepository implements StateRepository {
  public readonly driverName = 'memory' as const;
  public readonly persistenceWarning?: string;
  private state: WorkspaceState;

  constructor(persistenceWarning?: string) {
    this.state = createSeedState();
    this.persistenceWarning = persistenceWarning;
  }

  async getState(): Promise<WorkspaceState> {
    return structuredClone(this.state);
  }

  async saveState(state: WorkspaceState): Promise<void> {
    this.state = structuredClone(state);
  }

  async updateState<T>(updater: (draft: WorkspaceState) => Promise<T> | T): Promise<T> {
    const draft = structuredClone(this.state);
    const result = await updater(draft);
    this.state = draft;
    return result;
  }
}
