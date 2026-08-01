import { Card, CardBody, CardHeader } from '@/components/ui';
import { DOMAIN_META } from '@/features/interview/client';

interface WhyBuyersAskProps {
  domain: string | null;
  domainName: string;
  /** `er_coverage_requirement.buyer_reason`, seeded from the taxonomy. */
  buyerReason: string | null;
}

/**
 * The panel that sits beside every question.
 *
 * The reason is real content from `er_coverage_requirement.buyer_reason` — it
 * is never generated, so it cannot drift or invent a statistic.
 */
export function WhyBuyersAsk({
  domain,
  domainName,
  buyerReason,
}: WhyBuyersAskProps) {
  const purpose = domain ? DOMAIN_META[domain]?.purpose : null;

  if (!buyerReason && !purpose) {
    return (
      <Card>
        <CardHeader title="Why this matters" level={3} />
        <CardBody>
          <p className="text-sm text-ink-muted">
            Every question here comes off a real buyer’s diligence list. When
            one is on screen, this panel explains what they are actually
            checking.
          </p>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader title="Why buyers ask this" level={3} />
      <CardBody>
        {buyerReason ? (
          <p className="text-sm leading-relaxed">{buyerReason}</p>
        ) : null}

        {purpose ? (
          <p className="mt-3 border-t border-line pt-3 text-xs text-ink-muted">
            <span className="font-medium">{domainName}: </span>
            {purpose}
          </p>
        ) : null}
      </CardBody>
    </Card>
  );
}
