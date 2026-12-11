import fs from 'node:fs/promises';
import path from 'node:path';
import { createSeedState } from '../data/seedData.js';
import type { WorkspaceState } from '../types/domain.js';
import type { StateRepository } from './repository.js';

export class FileRepository implements StateRepository {
  public readonly driverName = 'file' as const;
  public readonly persistenceWarning?: string;
  private readonly filePath: string;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(filePath: string, persistenceWarning?: string) {
    this.filePath = filePath;
    this.persistenceWarning = persistenceWarning;
  }

  private async ensureInitialized(): Promise<WorkspaceState> {
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8');
      return JSON.parse(raw) as WorkspaceState;
    } catch {
      const initial = createSeedState();
      await this.writeAtomic(initial);
      return initial;
    }
  }

  private async writeAtomic(state: WorkspaceState): Promise<void> {
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
    const tmpPath = `${this.filePath}.${process.pid}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
    await fs.rename(tmpPath, this.filePath);
  }

  async getState(): Promise<WorkspaceState> {
    return this.ensureInitialized();
  }

  async saveState(state: WorkspaceState): Promise<void> {
    const next = this.writeQueue.then(() => this.writeAtomic(state));
    this.writeQueue = next.catch(() => {});
    await next;
  }

  async updateState<T>(updater: (draft: WorkspaceState) => Promise<T> | T): Promise<T> {
    let result!: T;
    const task = this.writeQueue.then(async () => {
      const current = await this.ensureInitialized();
      const draft = structuredClone(current);
      result = await updater(draft);
      await this.writeAtomic(draft);
    });
    this.writeQueue = task.catch(() => {});
    await task;
    return result;
  }
}
