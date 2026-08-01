/**
 * The dashboard's server-only entry point.
 *
 * Kept apart from `index.ts` because it imports `server-only`, and the main
 * barrel — which carries the traceability components other features embed —
 * must stay importable from a Client Component.
 */

export {
  APP_LINKS,
  readDashboard,
  type DashboardReadOutcome,
} from './read';
