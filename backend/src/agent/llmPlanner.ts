import { z } from 'zod';
import { env } from '../config/env.js';
import type { WorkspaceState } from '../types/domain.js';

export type MissionIntentType =
  | 'RESTOCK_PROCUREMENT'
  | 'CLEARANCE_PROMO'
  | 'B2B_CREDIT_REVIEW'
  | 'BUDGET_CRUNCH_RESTOCK';

export interface PlannedMissionBlueprint {
  missionType: MissionIntentType;
  missionTitle: string;
  reasoningSummary: string;
  targetSkus: string[];
  budgetCapIdr?: number;
  requestedQtyMultiplier?: number;
  discountPct?: number;
  quotaUnits?: number;
  promptHint?: string;
  stepTitles: {
    step1: string;
    step2: string;
    step3: string;
    step4: string;
    step5: string;
  };
}

const llmPlanSchema = z.object({
  missionType: z.enum([
    'RESTOCK_PROCUREMENT',
    'CLEARANCE_PROMO',
    'B2B_CREDIT_REVIEW',
    'BUDGET_CRUNCH_RESTOCK',
  ]),
  missionTitle: z.string().min(4).max(120),
  reasoningSummary: z.string().min(10).max(500),
  targetSkus: z.array(z.string()).default([]),
  budgetCapIdr: z.number().positive().optional(),
  requestedQtyMultiplier: z.number().positive().max(10).optional(),
  discountPct: z.number().min(5).max(45).optional(),
  quotaUnits: z.number().min(5).max(200).optional(),
  promptHint: z.string().optional(),
  stepTitles: z.object({
    step1: z.string().min(4),
    step2: z.string().min(4),
    step3: z.string().min(4),
    step4: z.string().min(4),
    step5: z.string().min(4),
  }),
});

function buildSystemPrompt(state: WorkspaceState): string {
  const skuLines = state.inventory
    .map((s) => `${s.sku} (${s.name}): stock=${s.stock}, velocity=${s.dailyVelocity}/day, status=${s.healthStatus}`)
    .join('\n');
  const creditLines = state.creditRequests
    .map((c) => `${c.id}: ${c.resellerName}, amount=${c.requestedAmountIdr}, status=${c.status}`)
    .join('\n');

  return `You are NiagaPilot's Agentic Planner for an Indonesian omnichannel UMKM ("${state.storeName}").
Analyze the user's operational prompt and return ONLY valid JSON matching the exact schema below.

Workspace Context:
- Operating Cash: Rp ${state.cashflow.operatingCashIdr}, Reserved: Rp ${state.cashflow.reservedCashIdr}, Payables: Rp ${state.cashflow.pendingPayablesIdr}, Safety Buffer: Rp ${state.policy.minCashBufferIdr}
- SKUs:\n${skuLines}
- Pending B2B Credit Requests:\n${creditLines}

Output JSON schema:
{
  "missionType": "RESTOCK_PROCUREMENT" | "CLEARANCE_PROMO" | "B2B_CREDIT_REVIEW" | "BUDGET_CRUNCH_RESTOCK",
  "missionTitle": "short Indonesian title",
  "reasoningSummary": "concise 2-sentence Indonesian reasoning of task decomposition and HITL risk boundary",
  "targetSkus": ["SKU-CODE"],
  "budgetCapIdr": number | undefined,
  "requestedQtyMultiplier": number | undefined,
  "discountPct": number | undefined,
  "quotaUnits": number | undefined,
  "promptHint": "optional reseller name",
  "stepTitles": {
    "step1": "Indonesian step 1 title",
    "step2": "Indonesian step 2 title",
    "step3": "Indonesian step 3 title",
    "step4": "Indonesian step 4 title",
    "step5": "Indonesian critical HITL checkpoint title"
  }
}`;
}

export async function generatePlanWithLLM(
  mode: 'gemini' | 'openai',
  prompt: string,
  state: WorkspaceState
): Promise<PlannedMissionBlueprint | null> {
  const systemPrompt = buildSystemPrompt(state);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    let rawText = '';

    if (mode === 'gemini') {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.geminiModel)}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      });
      if (!res.ok) {
        throw new Error(`Gemini HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else {
      const res = await fetch(`${env.openaiBaseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.openaiApiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: env.openaiModel,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt },
          ],
        }),
      });
      if (!res.ok) {
        throw new Error(`OpenAI HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      rawText = data.choices?.[0]?.message?.content || '';
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned) as unknown;
    return llmPlanSchema.parse(parsed) as PlannedMissionBlueprint;
  } catch (err) {
    console.warn('[NiagaPilot] Live LLM planner fallback triggered:', err instanceof Error ? err.message : err);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
