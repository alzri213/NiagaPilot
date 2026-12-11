import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { MemoryRepository } from '../src/storage/memoryRepository.js';

async function startTestServer() {
  const repo = new MemoryRepository();
  const app = createApp(repo);
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;
  return { server, baseUrl };
}

test('NiagaPilot Backend E2E: Health, Agentic Decomposition, HITL Edit/Approve/Reject, RBAC, and Reset', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    // 1. Health check
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { success: boolean; data: { status: string } };
    assert.equal(healthJson.success, true);
    assert.equal(healthJson.data.status, 'ok');

    // 2. Create restock mission -> should pause at HITL checkpoint
    const runRes = await fetch(`${baseUrl}/api/agent/runs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'Audit stok kritis dan susun PO restock paling aman',
        presetId: 'restock',
        actorName: 'Raka Pratama',
        actorRole: 'owner_approver',
      }),
    });
    assert.equal(runRes.status, 201);
    const runJson = (await runRes.json()) as {
      data: {
        id: string;
        status: string;
        planSteps: Array<{ toolName: string; status: string }>;
        checkpoints: Array<{
          id: string;
          status: string;
          proposedPayload: { actionType: string; items: Array<{ sku: string; name: string; qty: number; unitPriceIdr: number; subtotalIdr: number }>; notes: string };
        }>;
      };
    };
    const run = runJson.data;
    assert.equal(run.status, 'awaiting_approval');
    assert.ok(run.planSteps.length >= 4);
    const cp = run.checkpoints[0];
    assert.equal(cp.status, 'PENDING_APPROVAL');

    // 3. RBAC check: Auditor Viewer cannot approve
    const forbiddenRes = await fetch(`${baseUrl}/api/agent/runs/${run.id}/checkpoints/${cp.id}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decision: 'APPROVE',
        actorName: 'Bima Putra',
        actorRole: 'auditor_viewer',
      }),
    });
    assert.equal(forbiddenRes.status, 403);

    // 4. Edit & Approve by Owner -> mutates DB & dispatches webhook
    const editedItems = cp.proposedPayload.items.map((item, idx) =>
      idx === 0 ? { ...item, qty: Math.max(5, item.qty - 10) } : item
    );
    const approveRes = await fetch(`${baseUrl}/api/agent/runs/${run.id}/checkpoints/${cp.id}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decision: 'EDIT_AND_APPROVE',
        actorName: 'Raka Pratama',
        actorRole: 'owner_approver',
        note: 'Kurangi qty 10 unit untuk menjaga ruang gudang',
        editedPayload: {
          ...cp.proposedPayload,
          items: editedItems,
        },
      }),
    });
    assert.equal(approveRes.status, 200);
    const approveJson = (await approveRes.json()) as {
      data: { run: { status: string }; checkpoint: { status: string; diffSummary: unknown[] } };
    };
    assert.equal(approveJson.data.run.status, 'completed');
    assert.equal(approveJson.data.checkpoint.status, 'EDITED_AND_APPROVED');
    assert.ok(approveJson.data.checkpoint.diffSummary.length >= 1);

    // 5. Verify workspace has PO, FINALIZED document, and Webhook delivery
    const wsRes = await fetch(`${baseUrl}/api/workspace`);
    const wsJson = (await wsRes.json()) as {
      data: {
        state: {
          purchaseOrders: unknown[];
          webhooks: unknown[];
          documents: Array<{ status: string }>;
        };
      };
    };
    assert.equal(wsJson.data.state.purchaseOrders.length, 1);
    assert.equal(wsJson.data.state.webhooks.length, 1);
    assert.equal(wsJson.data.state.documents[0].status, 'FINALIZED');

    // 6. Test Adaptive Re-planning under Budget Crunch + Reject flow
    const crunchRes = await fetch(`${baseUrl}/api/agent/runs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'Restock besar semua SKU kopi sekaligus untuk persiapan lonjakan penjualan 30 hari',
        presetId: 'crunch',
        actorName: 'Raka Pratama',
        actorRole: 'owner_approver',
      }),
    });
    assert.equal(crunchRes.status, 201);
    const crunchRun = (await crunchRes.json()) as {
      data: { id: string; adaptiveReplanned: boolean; checkpoints: Array<{ id: string }> };
    };
    assert.equal(crunchRun.data.adaptiveReplanned, true);

    const rejectRes = await fetch(
      `${baseUrl}/api/agent/runs/${crunchRun.data.id}/checkpoints/${crunchRun.data.checkpoints[0].id}/decision`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision: 'REJECT',
          actorName: 'Raka Pratama',
          actorRole: 'owner_approver',
          note: 'Tunda dulu menunggu pembayaran reseller masuk',
        }),
      }
    );
    assert.equal(rejectRes.status, 200);

    // 7. Promo clearance mission + Approve
    const promoRunRes = await fetch(`${baseUrl}/api/agent/runs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'Deteksi SKU slow-moving dan buat promo diskon 20%',
        presetId: 'promo',
        actorName: 'Raka Pratama',
        actorRole: 'owner_approver',
      }),
    });
    assert.equal(promoRunRes.status, 201);
    const promoRun = (await promoRunRes.json()) as {
      data: { id: string; checkpoints: Array<{ id: string }> };
    };
    const promoApproveRes = await fetch(
      `${baseUrl}/api/agent/runs/${promoRun.data.id}/checkpoints/${promoRun.data.checkpoints[0].id}/decision`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision: 'APPROVE',
          actorName: 'Raka Pratama',
          actorRole: 'owner_approver',
        }),
      }
    );
    assert.equal(promoApproveRes.status, 200);

    // 8. B2B Credit review mission + Spike Simulator + Policy Update + CSV Audit Export
    const creditRunRes = await fetch(`${baseUrl}/api/agent/runs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'Evaluasi kredit reseller Toko Berkah Jaya',
        presetId: 'credit',
        actorName: 'Raka Pratama',
        actorRole: 'owner_approver',
      }),
    });
    assert.equal(creditRunRes.status, 201);

    const spikeRes = await fetch(`${baseUrl}/api/workspace/simulate-spike`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel: 'Shopee', intensity: 'flash_sale' }),
    });
    assert.equal(spikeRes.status, 200);

    const policyRes = await fetch(`${baseUrl}/api/workspace/policy`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        autoApprovePoMaxIdr: 750000,
        maxAutoPromoDiscountPct: 12,
        minCashBufferIdr: 5000000,
        requireHumanForB2BCredit: true,
        requireOwnerRoleAboveIdr: 1500000,
        externalWebhookUrl: '',
        actorName: 'Raka Pratama',
        actorRole: 'owner_approver',
      }),
    });
    assert.equal(policyRes.status, 200);

    const csvRes = await fetch(`${baseUrl}/api/workspace/audit-export?format=csv`);
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.ok(csvText.includes('eventType,actorName'));

    // 9. Reset System restores clean state
    const resetRes = await fetch(`${baseUrl}/api/system/reset`, { method: 'POST' });
    assert.equal(resetRes.status, 200);
    const resetWs = (await resetRes.json()) as {
      data: { state: { runs: unknown[]; purchaseOrders: unknown[] } };
    };
    assert.equal(resetWs.data.state.runs.length, 0);
    assert.equal(resetWs.data.state.purchaseOrders.length, 0);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
