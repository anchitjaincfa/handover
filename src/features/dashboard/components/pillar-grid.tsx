import Link from 'next/link';

import {
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EmptyState,
  PillarBar,
  cx,
} from '@/components/ui';
import type {
  PillarKey,
  PillarProjectionOutput,
} from '@/contracts/projections';
import { formatPct } from '@/lib/format';

import { PILLAR_LABEL, PILLAR_ORDER, PILLAR_QUESTION } from '../model';
import type { TraceRecord } from '../trace';
import { TraceDisclosure } from './trace';

/**
 * The eight weighted pillars. Each row clicks through to its own analysis.
 *
 * A pillar with too little evidence renders as "not scored" with a hatched
 * track — never as a zero. Zero would mean "you failed"; not scored means "we
 * have not asked you enough yet", and those are different sentences.
 */
export function PillarGrid({
  pillars,
  pillarBase,
  traces,
  className,
}: {
  pillars: readonly PillarProjectionOutput[];
  /** `/analysis/pillars` in the app, `/demo/pillars` in the demo. */
  pillarBase: string;
  traces?: Partial<Record<PillarKey, TraceRecord>>;
  className?: string;
}) {
  if (pillars.length === 0) {
    return (
      <Card className={className}>
        <CardHeader
          title="The eight pillars"
          description="What a buyer prices, broken into the eight things they actually look at."
        />
        <CardBody>
          <EmptyState
            bare
            title="No pillars scored yet"
            description="Each pillar appears as soon as 60% of its inputs are answered. The interview asks about them in order of weight, so the heaviest pillar — how much depends on you — is covered first."
          />
        </CardBody>
      </Card>
    );
  }

  const byKey = new Map(pillars.map((pillar) => [pillar.pillarKey, pillar]));
  const ordered = PILLAR_ORDER.map((key) => byKey.get(key)).filter(
    (pillar): pillar is PillarProjectionOutput => pillar !== undefined,
  );
  const unscored = ordered.filter((pillar) => !pillar.available).length;

  return (
    <Card className={className}>
      <CardHeader
        title="The eight pillars"
        description="Weighted out of 100. Open any one to see the metrics, the facts behind them, and what would move it."
      />

      <CardBody padding="none">
        <ul className="divide-y divide-line">
          {ordered.map((pillar) => {
            const trace = traces?.[pillar.pillarKey];
            const href = `${pillarBase}/${pillar.pillarKey}`;

            return (
              <li key={pillar.pillarKey} className="px-5 py-1">
                <Link
                  href={href}
                  className={cx(
                    'group block rounded-sm px-1 transition-colors',
                    'hover:bg-surface-sunken/70',
                  )}
                >
                  <PillarBar
                    label={PILLAR_LABEL[pillar.pillarKey]}
                    points={pillar.available ? pillar.points : null}
                    weight={pillar.publishedWeight}
                    inputCoverage={pillar.inputCoverage}
                    rationale={
                      pillar.rationale || PILLAR_QUESTION[pillar.pillarKey]
                    }
                  />
                </Link>

                {trace ? (
                  <div className="pb-3 pl-1">
                    <TraceDisclosure record={trace} />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </CardBody>

      <CardFooter>
        <span>
          {unscored === 0
            ? 'Every pillar has enough evidence to be scored.'
            : `${unscored} pillar${unscored === 1 ? '' : 's'} cannot be scored yet — not enough of the inputs are answered.`}
        </span>
        <span>
          Total published weight{' '}
          <span data-numeric="">
            {formatPct(
              ordered.reduce(
                (sum, pillar) => sum + pillar.publishedWeight,
                0,
              ),
              { decimals: 0 },
            )}
          </span>
        </span>
      </CardFooter>
    </Card>
  );
}
