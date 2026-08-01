import type { Metadata } from 'next';

import {
  ARTIFACT_TEMPLATES,
  CreateArtifactForm,
  buildDiligenceCoverage,
  diligenceAnswersBySection,
  listArtifacts,
  loadGenerationPacket,
  type DiligenceAnswer,
} from '@/features/artifacts';
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  LinkButton,
  PageContainer,
  PageHeader,
  ProgressBar,
  ProvenanceQuote,
  Stack,
  TBody,
  Table,
  THead,
  Td,
  Th,
  Tr,
} from '@/components/ui';
import { formatPct, humanizeKey } from '@/lib/format';

import { requirePageOrg } from '../_lib/guard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Diligence Q&A',
};

const STATE_TONE = {
  answered: 'positive',
  partial: 'caution',
  gap: 'critical',
  restricted: 'neutral',
} as const;

const STATE_LABEL = {
  answered: 'Answered',
  partial: 'Partly',
  gap: 'Nothing yet',
  restricted: 'Later stage',
} as const;

export default async function DiligencePage() {
  const guard = await requirePageOrg();
  if (!guard.ok) return guard.node;

  const { context } = guard;

  const packet = await loadGenerationPacket({
    orgId: context.orgId,
    orgName: context.orgName,
  });

  // Deterministic: this page works with the model switched off, because the
  // answers come from the fact store and the gaps come from its silences.
  const coverage = buildDiligenceCoverage(packet);
  const grouped = diligenceAnswersBySection(coverage);

  const existing = await listArtifacts(context.orgId, { type: 'diligence_qa' });
  const latest = existing[0] ?? null;

  return (
    <PageContainer>
      <Stack gap="lg">
        <PageHeader
          breadcrumbs={[
            { label: 'Documents', href: '/artifacts' },
            { label: 'Diligence Q&A' },
          ]}
          title="Diligence Q&amp;A"
          description="The questions a buyer and their lender will send within a week of signing an NDA, already filled in from what you have told us. The red ones are what they will find missing."
          actions={
            latest ? (
              <LinkButton
                href={`/artifacts/${latest.artifact.id}`}
                variant="secondary"
                size="sm"
              >
                Open the written pack
              </LinkButton>
            ) : null
          }
        />

        <Card>
          <CardBody className="space-y-4">
            <ProgressBar
              value={coverage.weightedCoveragePct}
              label="How much of the standard list you can answer today"
              valueLabel={formatPct(coverage.weightedCoveragePct, {
                decimals: 0,
              })}
              tone={
                coverage.weightedCoveragePct >= 70
                  ? 'positive'
                  : coverage.weightedCoveragePct >= 40
                    ? 'caution'
                    : 'critical'
              }
            />
            <div className="flex flex-wrap gap-2 text-2xs">
              <Badge tone="positive" size="sm">
                {coverage.answered} answered
              </Badge>
              <Badge tone="caution" size="sm">
                {coverage.partial} partly answered
              </Badge>
              <Badge tone="critical" size="sm">
                {coverage.gaps} with nothing behind them
              </Badge>
            </div>
            <p className="text-2xs text-ink-faint">
              Weighted so the questions a lender declines a file over count for
              more than the ones that merely slow things down.
            </p>
          </CardBody>
        </Card>

        {coverage.gaps > 0 ? (
          <Alert tone="caution" title="What a buyer will notice first">
            {coverage.gaps} of the {coverage.answers.length} standard questions
            have nothing behind them yet. Each one becomes a request, and a
            request that takes a fortnight to answer is a fortnight added to
            diligence.
          </Alert>
        ) : null}

        {grouped.map((group) => (
          <Card key={group.key}>
            <CardHeader
              title={group.title}
              description={`${group.answers.filter((a) => a.state === 'gap').length} of ${group.answers.length} unanswered.`}
            />
            <CardBody padding="none">
              <Table>
                <THead>
                  <Tr>
                    <Th>Question</Th>
                    <Th>Where you stand</Th>
                    <Th>What is missing</Th>
                  </Tr>
                </THead>
                <TBody>
                  {group.answers.map((answer) => (
                    <AnswerRow key={answer.question.id} answer={answer} />
                  ))}
                </TBody>
              </Table>
            </CardBody>
          </Card>
        ))}

        <Card>
          <CardHeader
            title="Write it up as a pack"
            description="Turns this list into a document a buyer can read, with an answer under each question and the open requests gathered at the end."
          />
          <CardBody>
            <CreateArtifactForm
              options={[
                {
                  type: 'diligence_qa',
                  label: ARTIFACT_TEMPLATES.diligence_qa.label,
                  description:
                    'The standard buyer question list, answered from your file.',
                  sectionCount:
                    ARTIFACT_TEMPLATES.diligence_qa.sections.length,
                },
              ]}
              fixedType="diligence_qa"
              canWrite={context.canWrite}
              submitLabel="Start the diligence pack"
            />
          </CardBody>
        </Card>
      </Stack>
    </PageContainer>
  );
}

function AnswerRow({ answer }: { answer: DiligenceAnswer }) {
  const { question } = answer;

  return (
    <Tr>
      <Td>
        <span className="font-medium text-ink-strong">{question.question}</span>
        <span className="mt-0.5 block text-2xs text-ink-faint">
          {question.whyAsked}
        </span>
        {answer.bestQuote ? (
          <span className="mt-1 inline-block">
            <ProvenanceQuote
              quote={answer.bestQuote.quote}
              source={answer.bestQuote.source ?? 'Exit interview'}
              sourceDate={answer.bestQuote.date}
              supports={question.question}
            />
          </span>
        ) : null}
      </Td>
      <Td>
        <Badge tone={STATE_TONE[answer.state]} size="sm">
          {STATE_LABEL[answer.state]}
        </Badge>
        {answer.documents.length > 0 ? (
          <span className="mt-1 block text-2xs text-ink-faint">
            {answer.documents.length} document
            {answer.documents.length === 1 ? '' : 's'} on file
          </span>
        ) : null}
      </Td>
      <Td muted className="max-w-sm">
        {answer.state === 'answered' ? (
          '—'
        ) : answer.state === 'restricted' ? (
          'Held back until a later disclosure stage.'
        ) : answer.missingFactKeys.length > 0 ? (
          <span className="text-xs">
            {answer.missingFactKeys
              .slice(0, 4)
              .map((key) => humanizeKey(key))
              .join(', ')}
            {answer.missingFactKeys.length > 4
              ? ` and ${answer.missingFactKeys.length - 4} more`
              : ''}
          </span>
        ) : (
          'Nothing recorded.'
        )}
      </Td>
    </Tr>
  );
}
