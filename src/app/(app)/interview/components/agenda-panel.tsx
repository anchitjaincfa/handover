import {
  Card,
  CardBody,
  CardHeader,
  ProgressRing,
  Stack,
} from '@/components/ui';
import { formatPct } from '@/lib/format';
import { ARC_META, type CoverageSnapshot } from '@/features/interview/client';

interface AgendaPanelProps {
  coverage: CoverageSnapshot;
  currentDomain: string | null;
}

/**
 * The three-arc agenda with a coverage ring per subject.
 *
 * This is agenda progress — how much of the question list is answered — and it
 * is deliberately not the readiness score. Merging the two would reward an
 * owner for inventing answers.
 */
export function AgendaPanel({ coverage, currentDomain }: AgendaPanelProps) {
  return (
    <Card>
      <CardHeader
        title="Where we are"
        description="Three conversations. You can jump between them at any time."
      />
      <CardBody>
        <Stack gap="md">
          {coverage.arcs.map((arc) => (
            <section key={arc.arc} aria-labelledby={`arc-${arc.arc}`}>
              <div className="flex items-baseline justify-between gap-3">
                <h3
                  id={`arc-${arc.arc}`}
                  className="text-sm font-medium"
                >
                  {ARC_META[arc.arc].ordinal}. {arc.label}
                </h3>
                <span className="text-xs text-ink-muted">
                  {formatPct(arc.coveragePct, { decimals: 0 })}
                </span>
              </div>

              <p className="mt-0.5 text-xs text-ink-muted">{arc.question}</p>

              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {arc.domains.map((domain) => {
                  const active = domain.domain === currentDomain;

                  return (
                    <li
                      key={domain.domain}
                      className={
                        active
                          ? 'flex items-center gap-2 rounded-md bg-accent-soft px-2 py-1.5'
                          : 'flex items-center gap-2 px-2 py-1.5'
                      }
                    >
                      <ProgressRing
                        value={domain.coveragePct}
                        size={34}
                        thickness={4}
                        label={`${domain.label} coverage`}
                      >
                        <span className="sr-only">
                          {formatPct(domain.coveragePct, { decimals: 0 })}
                        </span>
                      </ProgressRing>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-medium">
                          {domain.label}
                        </span>
                        <span className="block text-2xs text-ink-muted">
                          {domain.satisfied + domain.partial} of {domain.total}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </Stack>
      </CardBody>
    </Card>
  );
}
