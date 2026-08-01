import Link from 'next/link';

import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  KeyValueList,
  Select,
  SourceNote,
  Stat,
  StatCell,
  StatGroup,
  buttonClasses,
} from '@/components/ui';
import { domainLabel } from '@/features/collaboration';
import {
  formatDate,
  formatMoney,
  formatMoneyRange,
  formatMultipleRange,
  formatNumber,
} from '@/lib/format';

import { updateWorkItem } from './actions';
import {
  EFFORT_LABEL,
  HORIZON_LABEL,
  HORIZON_ORDER,
  PILLAR_LABEL,
  WORK_STATUS_LABEL,
  WORK_STATUS_TONE,
  WORK_TYPE_BLURB,
  WORK_TYPE_DONE_MEANS,
  WORK_TYPE_LABEL,
  WORK_TYPE_TONE,
  parseDescription,
  pillarWeightSentence,
  severityLabel,
  severityTone,
} from './copy';
import type { WorkItemDetail } from './queries';

export function WorkItemDetailView({
  detail,
  canWrite,
  canSeeMoney,
  path,
}: {
  detail: WorkItemDetail;
  canWrite: boolean;
  canSeeMoney: boolean;
  path: string;
}) {
  const { item, scenario, evidence, people } = detail;
  const parsed = parseDescription(item.description);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={WORK_TYPE_TONE[item.workType]}>
          {WORK_TYPE_LABEL[item.workType]}
        </Badge>
        <Badge tone={severityTone(item.priority)}>
          {severityLabel(item.priority)}
        </Badge>
        <Badge tone={WORK_STATUS_TONE[item.status]}>
          {WORK_STATUS_LABEL[item.status]}
        </Badge>
        {item.overdue ? <Badge tone="critical">Past its date</Badge> : null}
        <Badge tone="neutral">{domainLabel(item.domain)}</Badge>
      </div>

      <StatGroup columns={3}>
        <StatCell>
          <Stat
            label="Projected score lift"
            value={
              item.scoreLift === null
                ? 'Not yet calculated'
                : `+${formatNumber(item.scoreLift, { decimals: 1 })} points`
            }
            sub="Produced by the readiness scorer, not estimated here."
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Value scenario"
            value={
              canSeeMoney
                ? formatMoneyRange(item.impactLow, item.impactHigh, {
                    fallback: 'Not yet calculated',
                  })
                : 'Hidden'
            }
            sub={
              canSeeMoney
                ? 'Enterprise value, not cash in your pocket.'
                : 'Money figures are hidden from contributor logins.'
            }
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Effort and timeframe"
            value={item.effort ? EFFORT_LABEL[item.effort] : 'Not sized'}
            sub={
              item.horizon
                ? HORIZON_LABEL[item.horizon]
                : 'No timeframe set yet.'
            }
          />
        </StatCell>
      </StatGroup>

      <Card>
        <CardHeader
          title="What a buyer sees today"
          description={WORK_TYPE_BLURB[item.workType]}
          level={3}
        />
        <CardBody>
          {parsed.buyerView ? (
            <p className="measure text-sm leading-relaxed whitespace-pre-wrap text-ink">
              {parsed.buyerView}
            </p>
          ) : (
            <p className="measure text-sm text-ink-muted">
              No description was recorded with this job, so all a buyer has is
              the heading above. Add a sentence describing what they would find,
              and everyone working on it will know what &ldquo;done&rdquo; looks
              like.
            </p>
          )}
          {parsed.rest ? (
            <p className="measure mt-3 text-sm leading-relaxed whitespace-pre-wrap text-ink-muted">
              {parsed.rest}
            </p>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Why it costs money" level={3} />
        <CardBody className="space-y-3">
          {parsed.cost ? (
            <p className="measure text-sm leading-relaxed whitespace-pre-wrap text-ink">
              {parsed.cost}
            </p>
          ) : null}

          {pillarWeightSentence(item.pillarKey) ? (
            <p className="measure text-sm text-ink">
              {pillarWeightSentence(item.pillarKey)}
            </p>
          ) : null}

          {item.pillarKey ? (
            <Link
              href={`/analysis/pillars/${item.pillarKey}`}
              className="inline-block text-sm font-medium text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent"
            >
              See how {PILLAR_LABEL[item.pillarKey]} is scored
            </Link>
          ) : null}

          {!parsed.cost && !item.pillarKey ? (
            <p className="measure text-sm text-ink-muted">
              This job is not tied to one of the eight scored pillars, so there
              is no score consequence to state. It is on the plan because it
              still has to be done before a sale.
            </p>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="The fix" level={3} />
        <CardBody className="space-y-3">
          {parsed.fix ? (
            <p className="measure text-sm leading-relaxed whitespace-pre-wrap text-ink">
              {parsed.fix}
            </p>
          ) : null}
          <p className="measure text-sm text-ink-muted">
            {WORK_TYPE_DONE_MEANS[item.workType]}
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="The evidence behind it"
          description="Where this came from. Nothing on this page is generated from an opinion."
          level={3}
        />
        <CardBody>
          <KeyValueList
            layout="stacked"
            items={evidence.map((line, index) => ({
              key: `${line.label}-${index}`,
              label: line.label,
              value: line.detail,
            }))}
          />
          {parsed.evidence ? (
            <p className="measure mt-3 text-sm text-ink-muted">
              {parsed.evidence}
            </p>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="The dollar scenario, and what it assumes"
          description="Stated in full so you can argue with it. A scenario is not an offer."
          level={3}
        />
        <CardBody className="space-y-4">
          {!scenario.available ? (
            <Alert tone="info">
              {scenario.unavailableReason ??
                'No dollar scenario is available for this job yet.'}
            </Alert>
          ) : (
            <>
              <KeyValueList
                items={[
                  {
                    key: 'range',
                    label: 'Change in enterprise value if this is fixed',
                    value: formatMoneyRange(
                      scenario.impactLow,
                      scenario.impactHigh,
                    ),
                  },
                  {
                    key: 'lift',
                    label: 'Change in readiness score',
                    value:
                      scenario.scoreLift === null
                        ? 'Not calculated'
                        : `+${formatNumber(scenario.scoreLift, { decimals: 1 })} points`,
                  },
                  {
                    key: 'sde',
                    label: 'Normalized earnings the scenario multiplies',
                    value: formatMoney(scenario.normalizedSde, {
                      fallback: 'Not yet calculated',
                    }),
                  },
                  {
                    key: 'multiple',
                    label: 'Multiple range in use',
                    value: formatMultipleRange(
                      scenario.multipleLow,
                      scenario.multipleHigh,
                      { fallback: 'Not yet calculated' },
                    ),
                  },
                ]}
              />

              {scenario.assumptions.length > 0 ? (
                <ul className="measure list-disc space-y-1.5 pl-5 text-sm text-ink-muted">
                  {scenario.assumptions.map((assumption, index) => (
                    <li key={index}>{assumption}</li>
                  ))}
                </ul>
              ) : null}

              {scenario.projectionVersions.length > 0 ? (
                <SourceNote
                  source={scenario.projectionVersions.join(' · ')}
                  asOf={
                    scenario.computedAt
                      ? formatDate(scenario.computedAt)
                      : undefined
                  }
                />
              ) : null}
            </>
          )}
        </CardBody>
      </Card>

      {canWrite ? (
        <Card>
          <CardHeader
            title="Update this job"
            description="Marking it done records the completion and moves the projected score. The recorded score changes at the next score run."
            level={3}
          />
          <CardBody>
            <form
              action={updateWorkItem}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              <input type="hidden" name="orgId" value={item.orgId} />
              <input type="hidden" name="workItemId" value={item.id} />
              <input type="hidden" name="path" value={path} />

              <label className="flex flex-col gap-1">
                <span className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
                  Status
                </span>
                <Select
                  name="status"
                  size="sm"
                  defaultValue={item.status}
                  options={(
                    [
                      'open',
                      'in_progress',
                      'blocked',
                      'done',
                      'dismissed',
                    ] as const
                  ).map((value) => ({
                    value,
                    label: WORK_STATUS_LABEL[value],
                  }))}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
                  Owner
                </span>
                <Select
                  name="assignee"
                  size="sm"
                  defaultValue={item.assigneeUserId ?? 'unassigned'}
                  options={[
                    { value: 'unassigned', label: 'Nobody yet' },
                    ...people.map((person) => ({
                      value: person.userId,
                      label: person.displayName,
                    })),
                  ]}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
                  Due date
                </span>
                <input
                  type="date"
                  name="dueDate"
                  defaultValue={item.dueDate ?? ''}
                  className="h-8 rounded-md border border-line-strong bg-surface px-2.5 text-sm text-ink"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-2xs font-medium tracking-wide text-ink-muted uppercase">
                  Timeframe
                </span>
                <Select
                  name="horizon"
                  size="sm"
                  defaultValue={item.horizon ?? ''}
                  options={[
                    { value: '', label: 'No timeframe' },
                    ...HORIZON_ORDER.map((value) => ({
                      value,
                      label: HORIZON_LABEL[value],
                    })),
                  ]}
                />
              </label>

              <div className="sm:col-span-2 lg:col-span-4">
                <Button type="submit" size="sm">
                  Save changes
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      ) : (
        <Alert tone="info">
          Your access is read-only, so you can see this job but not change it.
        </Alert>
      )}

      <div data-print="hide">
        <Link
          href="/work"
          className={buttonClasses({ variant: 'ghost', size: 'sm' })}
        >
          Back to the action plan
        </Link>
      </div>
    </div>
  );
}
