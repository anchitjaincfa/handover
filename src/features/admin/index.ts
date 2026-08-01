/**
 * Admin — an operator's view over the organizations the signed-in account can
 * already read, gated on an explicit email allowlist.
 *
 * There is deliberately no cross-tenant path: no service-role key exists, so
 * row-level security still applies to every query here. Both pages say so.
 */

export {
  adminAllowlist,
  checkAdminAccess,
  type AdminGate,
} from './allowlist';

export {
  loadAdminMetrics,
  loadAdminScope,
  loadAiLedger,
  type AdminMetrics,
  type AdminScope,
  type AiErrorRow,
  type AiLedger,
  type AiModelRow,
  type AiPurposeRow,
  type ArcFunnelRow,
} from './queries';

export {
  AdminGateNotice,
  AdminMetricsView,
  AiLedgerView,
  LocalAdminNotice,
} from './admin-views';
