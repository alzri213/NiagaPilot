import { createSeedState } from '../data/seedData.js';
import type { WorkspaceState } from '../types/domain.js';
import type { StateRepository } from './repository.js';

export class UpstashRepository implements StateRepository {
  public readonly driverName = 'upstash' as const;
  private readonly restUrl: string;
  private readonly restToken: string;
  private readonly key: string;

  constructor(restUrl: string, restToken: string, key: string) {
    this.restUrl = restUrl.replace(/\/$/, '');
    this.restToken = restToken;
    this.key = key;
  }

  private async command<T>(args: Array<string>): Promise<T> {
    const res = await fetch(this.restUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.restToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
    });
    if (!res.ok) {
      throw new Error(`Upstash HTTP ${res.status}: ${await res.text()}`);
    }
    const json = (await res.json()) as { result: T; error?: string };
    if (json.error) {
      throw new Error(`Upstash Redis error: ${json.error}`);
    }
    return json.result;
  }

  async getState(): Promise<WorkspaceState> {
    const raw = await this.command<string | null>(['GET', this.key]);
    if (!raw) {
      const initial = createSeedState();
      await this.saveState(initial);
      return initial;
    }
    return JSON.parse(raw) as WorkspaceState;
  }

  async saveState(state: WorkspaceState): Promise<void> {
    await this.command(['SET', this.key, JSON.stringify(state)]);
  }

  async updateState<T>(updater: (draft: WorkspaceState) => Promise<T> | T): Promise<T> {
    const current = await this.getState();
    const draft = structuredClone(current);
    const result = await updater(draft);
    await this.saveState(draft);
    return result;
  }
}
