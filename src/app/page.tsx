import { PublicShell } from '@/components/app-shell';
import {
  Card,
  CardBody,
  PageContainer,
  PageHeader,
  SourceNote,
  Stack,
} from '@/components/ui';
import {
  LIQUIDITY_GAP_PAIR,
  formatBenchmarkSource,
} from '@/data/benchmarks';

/**
 * TEMPORARY PLACEHOLDER — integration scaffold only.
 *
 * A `/` route must exist for `next build` to produce anything. The marketing
 * home page belongs to the public-surface worker, who should replace this file
 * wholesale. See INTEGRATION_NOTES.md.
 */
export default function HomePage() {
  return (
    <PublicShell>
      <PageContainer>
        <Stack gap="lg">
          <PageHeader
            title="Know what your business is worth to a buyer"
            description="Handover interviews you about how your business actually runs, scores how ready it is to sell, and writes the documents a buyer will ask for. It takes an afternoon, not a quarter."
          />

          <Card>
            <CardBody padding="roomy">
              <Stack gap="sm">
                {LIQUIDITY_GAP_PAIR.map((record) => (
                  <div key={record.key}>
                    <p className="text-sm text-ink">{record.statement}</p>
                    <SourceNote
                      className="mt-1"
                      source={formatBenchmarkSource(record)}
                    />
                  </div>
                ))}
              </Stack>
            </CardBody>
          </Card>
        </Stack>
      </PageContainer>
    </PublicShell>
  );
}
