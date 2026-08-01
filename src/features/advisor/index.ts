/**
 * Advisor — the broker, CPA and exit-planner portfolio.
 *
 * Access is `er_advisor_link` and nothing else. An advisor cannot connect
 * themselves to a business: `er_advisor_link_write` requires org admin on the
 * BUSINESS side, so the invite flow is a copyable link the client confirms.
 */

export {
  getAdvisorOrgSummary,
  listOwnedBusinesses,
  loadAdvisorPortfolio,
  loadClientDetail,
  readAdvisorBranding,
  type AdvisorBranding,
  type AdvisorPortfolio,
  type ClientCard,
  type ClientDetail,
  type PortfolioAnalytics,
} from './queries';

export {
  connectAdvisor,
  recordClientInvite,
  revokeAdvisorLink,
  saveAdvisorBranding,
} from './actions';

export {
  IDLE_ADVISOR_RESULT,
  type AdvisorActionResult,
} from './action-state';

export { ClientCardView, PortfolioView } from './portfolio-view';
export { InviteClientPanel } from './invite-client-panel';
export { BrandingForm } from './branding-form';
export { ConnectAdvisorForm } from './connect-form';
