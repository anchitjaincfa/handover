import {
  Card,
  CardBody,
  CardHeader,
  CountBadge,
  EmptyState,
  EvidenceBadge,
} from '@/components/ui';
import type { CapturedItemView } from '@/features/interview/client';

interface CapturedPanelProps {
  items: CapturedItemView[];
}

/**
 * The running list of what this sitting has actually written down.
 *
 * Every row is a real `er_observation` with the owner's own words behind it.
 * Rows that can move the readiness score are marked, because the difference
 * between "we recorded that" and "that counts" is the whole product.
 */
export function CapturedPanel({ items }: CapturedPanelProps) {
  const recent = [...items].slice(-12).reverse();

  return (
    <Card>
      <CardHeader
        title="Captured so far"
        level={3}
        actions={
          items.length > 0 ? <CountBadge value={items.length} /> : undefined
        }
      />
      <CardBody padding={items.length === 0 ? 'default' : 'tight'}>
        {items.length === 0 ? (
          <EmptyState
            bare
            size="sm"
            title="Nothing written down yet"
            description="As you answer, each thing this pulls out of your words appears here, with the sentence it came from."
          />
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((item, index) => (
              <li key={`${item.key}-${index}`} className="py-2.5 first:pt-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium">{item.label}</p>
                  <EvidenceBadge grade={item.evidenceGrade} variant="pips" />
                </div>

                <p className="mt-0.5 text-xs text-ink-muted">
                  {item.entityName}: {item.displayValue}
                </p>

                {item.quote ? (
                  <p className="mt-1 border-l-2 border-accent/40 pl-2 text-2xs italic text-ink-muted">
                    “{item.quote.slice(0, 160)}
                    {item.quote.length > 160 ? '…' : ''}”
                  </p>
                ) : null}

                {item.scoreEligible ? (
                  <p className="mt-1 text-2xs text-ink-faint">
                    Counts towards the readiness score
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
