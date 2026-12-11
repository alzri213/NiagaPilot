import type {
  AgentRun,
  CheckpointPayload,
  DemoRole,
  HitlCheckpoint,
  PolicyConfig,
  WorkspaceResponse,
} from '../types/niagapilot';

const RAW_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:4000';
export const API_BASE_URL = RAW_BASE.replace(/\/$/, '');

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  const json = (await res.json().catch(() => null)) as {
    success?: boolean;
    data?: T;
    error?: { code?: string; message?: string };
  } | null;

  if (!res.ok || !json?.success) {
    throw new ApiClientError(
      res.status,
      json?.error?.code || 'API_ERROR',
      json?.error?.message || `Permintaan API gagal (HTTP ${res.status})`
    );
  }

  return json.data as T;
}

export const apiClient = {
  getWorkspace(): Promise<WorkspaceResponse> {
    return request<WorkspaceResponse>('/api/workspace');
  },

  createAgentRun(body: {
    prompt: string;
    presetId?: string;
    actorName: string;
    actorRole: DemoRole;
  }): Promise<AgentRun> {
    return request<AgentRun>('/api/agent/runs', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  submitDecision(
    runId: string,
    checkpointId: string,
    body: {
      decision: 'APPROVE' | 'EDIT_AND_APPROVE' | 'REJECT';
      actorName: string;
      actorRole: DemoRole;
      note?: string;
      editedPayload?: Partial<CheckpointPayload>;
    }
  ): Promise<{ run: AgentRun; checkpoint: HitlCheckpoint }> {
    return request<{ run: AgentRun; checkpoint: HitlCheckpoint }>(
      `/api/agent/runs/${runId}/checkpoints/${checkpointId}/decision`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      }
    );
  },

  updatePolicy(
    policy: PolicyConfig & { actorName: string; actorRole: DemoRole }
  ): Promise<WorkspaceResponse> {
    return request<WorkspaceResponse>('/api/workspace/policy', {
      method: 'PUT',
      body: JSON.stringify(policy),
    });
  },

  simulateSpike(body: {
    channel: 'Shopee' | 'Tokopedia' | 'POS Kasir';
    intensity: 'normal' | 'flash_sale';
    actorName: string;
    actorRole: DemoRole;
  }): Promise<WorkspaceResponse> {
    return request<WorkspaceResponse>('/api/workspace/simulate-spike', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  resetSystem(): Promise<WorkspaceResponse> {
    return request<WorkspaceResponse>('/api/system/reset', {
      method: 'POST',
    });
  },

  getAuditExportUrl(format: 'csv' | 'json'): string {
    return `${API_BASE_URL}/api/workspace/audit-export?format=${format}`;
  },
};
