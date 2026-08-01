import type { Metadata } from 'next';

import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  KeyValueList,
  PageHeader,
  Stack,
} from '@/components/ui';
import { env } from '@/config/env';
import { formatMoney } from '@/lib/format';
import { requireOrgContext } from '@/features/org';

export const metadata: Metadata = {
  title: 'Plan',
  robots: { index: false, follow: false },
};

/**
 * Plan and entitlements.
 *
 * `BILLING_MODE` is `disabled | mock | stripe`. In `mock` — the only mode this
 * build ships with — the screen says so in the first line rather than
 * pretending there is a card on file. Nothing here charges anybody, and the
 * page never implies otherwise.
 */

const PRICING = {
  assessment: 499,
  keepCurrentMonthly: 99,
} as const;

const INCLUDED = [
  'The full exit interview across all fourteen areas',
  'Your readiness score with all eight areas broken out',
  'Evidence completeness, kept separate from the score',
  'Owner-dependency map, customer concentration and seasonality',
  'SDE normalization with a defensibility rating on every add-back',
  'An indicative valuation range and a net-proceeds waterfall',
  'The operating playbook, SOP library, objection pack and diligence Q&A',
  'Disclosure-staged share links with an access log',
  'Seats for your CPA, your attorney and your broker',
];

export default async function BillingSettingsPage() {
  const context = await requireOrgContext('/settings/billing');
  const mode = env.BILLING_MODE;

  return (
    <Stack gap="lg">
      <PageHeader
        title="Plan"
        description="What this business is entitled to, and what it would cost."
        status={
          mode === 'mock' ? (
            <Badge tone="caution">Not charging</Badge>
          ) : mode === 'disabled' ? (
            <Badge>Billing off</Badge>
          ) : (
            <Badge tone="info">Live billing</Badge>
          )
        }
      />

      {mode !== 'stripe' ? (
        <Alert
          tone="caution"
          title={
            mode === 'mock'
              ? 'No payment is being taken'
              : 'Billing is switched off'
          }
        >
          {mode === 'mock'
            ? 'This build runs with billing in demonstration mode. Every feature is unlocked, no card is stored, and nothing will ever be charged. The prices below are what the product is intended to cost.'
            : 'Billing is disabled on this installation. Everything is available and nothing is charged.'}
        </Alert>
      ) : null}

      <Card>
        <CardHeader title={context.org.name} description="Current entitlement" />
        <CardBody>
          <KeyValueList
            items={[
              {
                key: 'plan',
                label: 'Plan',
                value: 'Full access',
                note:
                  mode === 'stripe'
                    ? undefined
                    : 'Granted because billing is not live in this build.',
              },
              {
                key: 'assessment',
                label: 'One-off assessment',
                value: formatMoney(PRICING.assessment),
                note: 'The interview, the score and every document it produces.',
              },
              {
                key: 'keep-current',
                label: 'Keep it current',
                value: `${formatMoney(PRICING.keepCurrentMonthly)} a month`,
                note: 'Refresh sessions, staleness tracking and a changelog of what changed.',
              },
              {
                key: 'seats',
                label: 'Advisor seats',
                value: 'Included',
                note: 'Your CPA, attorney and broker do not pay to look at your business.',
              },
            ]}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="What is included" />
        <CardBody>
          <ul className="measure list-disc space-y-1.5 pl-5 text-sm text-ink-muted">
            {INCLUDED.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Cancelling" />
        <CardBody>
          <p className="measure text-sm text-ink-muted">
            Stopping the monthly plan leaves everything you have already
            produced in place — you keep reading it and printing it, it just
            stops being refreshed. Removing the business and its data
            altogether is a separate, deliberate action on the{' '}
            <a href="/settings/data" className="underline hover:text-ink">
              your data
            </a>{' '}
            page.
          </p>
        </CardBody>
      </Card>
    </Stack>
  );
}
