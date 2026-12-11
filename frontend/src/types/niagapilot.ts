export type DemoRole = 'owner_approver' | 'ops_manager' | 'auditor_viewer';

export interface DemoAccount {
  id: string;
  name: string;
  email: string;
  demoPasscode: string;
  role: DemoRole;
  roleLabel: string;
  permissionsSummary: string;
}

export type SkuHealthStatus = 'CRITICAL' | 'LOW' | 'HEALTHY' | 'SLOW_MOVING';

export interface SkuItem {
  id: string;
  sku: string;
  name: string;
  category: 'Coffee' | 'Packaging' | 'Snack' | 'Bundle';
  stock: number;
  reorderPoint: number;
  safetyStock: number;
  dailyVelocity: number;
  unitCostIdr: number;
  sellingPriceIdr: number;
  supplierId: string;
  channelSplit: {
    shopee: number;
    tokopedia: number;
    pos: number;
  };
  promoDiscountPct: number;
  daysUntilStockout: number;
  healthStatus: SkuHealthStatus;
}

export interface Supplier {
  id: string;
  name: string;
  contactChannel: string;
  leadTimeDays: number;
  reliabilityScore: number;
  minOrderIdr: number;
  webhookEndpoint: string;
}

export interface ChannelOrder {
  id: string;
  orderNumber: string;
  channel: 'Shopee' | 'Tokopedia' | 'POS Kasir' | 'B2B Reseller';
  sku: string;
  productName: string;
  qty: number;
  totalIdr: number;
  createdAt: string;
}

export interface PayableItem {
  id: string;
  invoiceNumber: string;
  supplierName: string;
  amountIdr: number;
  dueInDays: number;
  status: 'DUE_SOON' | 'SCHEDULED' | 'PAID';
}

export interface B2BCreditRequest {
  id: string;
  resellerName: string;
  city: string;
  tier: 'TIER_A' | 'TIER_B' | 'NEW';
  requestedAmountIdr: number;
  paymentTermsDays: number;
  latePayments90d: number;
  outstandingArIdr: number;
  historicalOrdersCount: number;
  itemsSummary: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface PurchaseOrderLine {
  sku: string;
  name: string;
  qty: number;
  unitPriceIdr: number;
  subtotalIdr: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  items: PurchaseOrderLine[];
  totalIdr: number;
  status: 'APPROVED' | 'DISPATCHED' | 'CANCELLED';
  notes: string;
  createdAt: string;
  approvedBy: string;
  editedByHuman: boolean;
  webhookReceiptId?: string;
}

export interface PromoCampaignLine {
  sku: string;
  name: string;
  originalPriceIdr: number;
  discountPct: number;
  promoPriceIdr: number;
  unitCostIdr: number;
  netMarginPct: number;
}

export interface PromoCampaign {
  id: string;
  campaignCode: string;
  title: string;
  channels: Array<'Shopee' | 'Tokopedia'>;
  quotaUnits: number;
  items: PromoCampaignLine[];
  avgNetMarginPct: number;
  status: 'LIVE' | 'CANCELLED';
  createdAt: string;
  approvedBy: string;
  editedByHuman: boolean;
}

export interface GeneratedDocument {
  id: string;
  docNumber: string;
  docType: 'PURCHASE_ORDER' | 'PROMO_BRIEF' | 'CREDIT_MEMO';
  title: string;
  counterparty: string;
  status: 'DRAFT' | 'FINALIZED' | 'VOID';
  createdAt: string;
  totalIdr: number;
  summary: string;
  lineItems: Array<{
    code: string;
    label: string;
    qty: number;
    unitValueIdr: number;
    subtotalIdr: number;
  }>;
  metadata: Record<string, string | number | boolean>;
}

export interface PolicyConfig {
  autoApprovePoMaxIdr: number;
  maxAutoPromoDiscountPct: number;
  minCashBufferIdr: number;
  requireHumanForB2BCredit: boolean;
  requireOwnerRoleAboveIdr: number;
  externalWebhookUrl: string;
}

export interface SubTask {
  id: string;
  order: number;
  title: string;
  description: string;
  toolName: string;
  riskLevel: 'low' | 'medium' | 'high';
  status: 'pending' | 'running' | 'completed' | 'waiting_approval' | 'rejected' | 'skipped' | 'failed';
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
  inputSummary: string;
  outputSummary?: string;
  rawInput: Record<string, unknown>;
  rawOutput?: Record<string, unknown>;
  adaptiveNote?: string;
}

export interface PurchaseOrderActionPayload {
  actionType: 'CREATE_PURCHASE_ORDER';
  supplierId: string;
  supplierName: string;
  notes: string;
  items: PurchaseOrderLine[];
  totalIdr: number;
}

export interface PromoActionPayload {
  actionType: 'PUBLISH_MARKETPLACE_PROMO';
  title: string;
  channels: Array<'Shopee' | 'Tokopedia'>;
  quotaUnits: number;
  discountPct: number;
  items: PromoCampaignLine[];
  avgNetMarginPct: number;
}

export interface CreditActionPayload {
  actionType: 'AUTHORIZE_B2B_CREDIT';
  creditRequestId: string;
  resellerName: string;
  approvedLimitIdr: number;
  paymentTermsDays: number;
  requireDepositPct: number;
  riskNotes: string;
}

export type CheckpointPayload =
  | PurchaseOrderActionPayload
  | PromoActionPayload
  | CreditActionPayload;

export interface DiffEntry {
  field: string;
  before: string | number;
  after: string | number;
}

export interface HitlCheckpoint {
  id: string;
  runId: string;
  subTaskId: string;
  actionType: CheckpointPayload['actionType'];
  title: string;
  rationale: string;
  riskLevel: 'MEDIUM' | 'HIGH';
  requiredRole: DemoRole;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'EDITED_AND_APPROVED' | 'REJECTED';
  proposedPayload: CheckpointPayload;
  finalPayload?: CheckpointPayload;
  financialImpact: {
    cashBeforeIdr: number;
    cashAfterIdr: number;
    deltaIdr: number;
    bufferBreached: boolean;
    marginImpactPct?: number;
  };
  decisionBy?: string;
  decisionByRole?: DemoRole;
  decisionNote?: string;
  decidedAt?: string;
  diffSummary: DiffEntry[];
}

export interface AgentRun {
  id: string;
  missionTitle: string;
  prompt: string;
  engineMode: 'gemini' | 'openai' | 'deterministic';
  actorName: string;
  actorRole: DemoRole;
  status: 'running' | 'awaiting_approval' | 'completed' | 'rejected' | 'failed';
  reasoningSummary: string;
  adaptiveReplanned: boolean;
  planSteps: SubTask[];
  checkpoints: HitlCheckpoint[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  eventType: string;
  runId?: string;
  checkpointId?: string;
  actorName: string;
  actorRole: DemoRole;
  summary: string;
  toolName?: string;
  durationMs?: number;
  beforeData?: unknown;
  afterData?: unknown;
  metadata?: Record<string, unknown>;
}

export interface WebhookDelivery {
  id: string;
  timestamp: string;
  eventName: string;
  targetUrl: string;
  mode: 'builtin_inbox' | 'external_http';
  statusCode: number;
  latencyMs: number;
  success: boolean;
  payload: Record<string, unknown>;
  responseBody: Record<string, unknown>;
}

export interface WorkspaceState {
  storeName: string;
  storeTagline: string;
  lastResetAt: string;
  demoAccounts: DemoAccount[];
  inventory: SkuItem[];
  suppliers: Supplier[];
  channelOrders: ChannelOrder[];
  cashflow: {
    operatingCashIdr: number;
    reservedCashIdr: number;
    pendingPayablesIdr: number;
    pendingReceivablesIdr: number;
    payablesSchedule: PayableItem[];
  };
  creditRequests: B2BCreditRequest[];
  purchaseOrders: PurchaseOrder[];
  promoCampaigns: PromoCampaign[];
  documents: GeneratedDocument[];
  policy: PolicyConfig;
  runs: AgentRun[];
  auditLogs: AuditEvent[];
  webhooks: WebhookDelivery[];
}

export interface ForecastPoint {
  day: number;
  label: string;
  baselineCashIdr: number;
  projectedCashIdr: number;
  safetyFloorIdr: number;
}

export interface WorkspaceSummary {
  operatingCashIdr: number;
  reservedCashIdr: number;
  availableCashIdr: number;
  pendingPayablesIdr: number;
  pendingReceivablesIdr: number;
  minCashBufferIdr: number;
  safeProcurementBudgetIdr: number;
  forecast14Days: ForecastPoint[];
  criticalSkusCount: number;
  lowSkusCount: number;
  slowMovingCount: number;
  pendingCheckpointsCount: number;
  totalAuditEvents: number;
  totalWebhooksDispatched: number;
  aiMode: 'gemini' | 'openai' | 'deterministic';
  storageDriver: 'file' | 'memory' | 'upstash';
  persistenceWarning: string | null;
}

export interface WorkspaceResponse {
  state: WorkspaceState;
  summary: WorkspaceSummary;
}
