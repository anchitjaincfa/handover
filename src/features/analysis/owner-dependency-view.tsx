import {
  Badge,
  BarChart,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Stack,
  Stat,
  StatCell,
  StatGroup,
  TBody,
  Table,
  Td,
  Th,
  ThRow,
  Tr,
} from '@/components/ui';
import { UNKNOWN_DISPLAY, formatNumber, formatPct } from '@/lib/format';
import {
  TASK_CRITICALITY_LABEL,
  TASK_DELEGABILITY_LABEL,
  type AnalysisBundle,
  type OwnerTask,
} from '@/projections';

/**
 * The owner-dependency map: everything the owner personally does, how many
 * hours it takes, how hard it is to hand over, and who could take it.
 */

const DIFFICULTY_LABEL: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Write it down and hand it over',
  2: 'A few weeks of shadowing',
  3: 'Months of training',
  4: 'Needs a licence, credit or authority nobody else has',
  5: 'A personal relationship — may not transfer at all',
};

function difficultyTone(difficulty: 1 | 2 | 3 | 4 | 5 | null) {
  if (difficulty === null) return 'neutral' as const;
  if (difficulty >= 5) return 'critical' as const;
  if (difficulty >= 4) return 'caution' as const;
  if (difficulty >= 3) return 'info' as const;
  return 'positive' as const;
}

export function OwnerDependencyView({ bundle }: { bundle: AnalysisBundle }) {
  const owner = bundle.score.bundle.owner_dependency.value;

  const difficultyBars = ([1, 2, 3, 4, 5] as const)
    .filter((level) => owner.hoursByDifficulty[level] > 0)
    .map((level) => ({
      key: String(level),
      label: DIFFICULTY_LABEL[level],
      value: owner.hoursByDifficulty[level],
      display: `${formatNumber(owner.hoursByDifficulty[level], { decimals: 1 })} hrs/week`,
      tone: difficultyTone(level),
    }));

  return (
    <Stack gap="lg">
      <StatGroup columns={4}>
        <StatCell>
          <Stat
            label="Your week"
            value={
              owner.ownerHoursPerWeek === null
                ? UNKNOWN_DISPLAY
                : `${owner.ownerHoursPerWeek} hrs`
            }
            sub="Hours you work in a normal week"
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Only you can do it"
            value={
              owner.exclusiveCriticalProcessCount === null
                ? UNKNOWN_DISPLAY
                : String(owner.exclusiveCriticalProcessCount)
            }
            sub="Jobs that stop revenue and cannot be delegated today"
            tone={
              (owner.exclusiveCriticalProcessCount ?? 0) > 0
                ? 'critical'
                : 'neutral'
            }
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Revenue that is yours personally"
            value={
              owner.relationshipOwnedRevenuePct === null
                ? UNKNOWN_DISPLAY
                : formatPct(owner.relationshipOwnedRevenuePct)
            }
            sub="Customers who deal mainly with you"
          />
        </StatCell>
        <StatCell>
          <Stat
            label="Longest time away"
            value={
              owner.longestUnattendedDays === null
                ? UNKNOWN_DISPLAY
                : `${owner.longestUnattendedDays} days`
            }
            sub="The cheapest proof this is a business, not a job"
          />
        </StatCell>
      </StatGroup>

      {difficultyBars.length > 0 ? (
        <Card>
          <CardHeader
            title="How hard each hour is to hand over"
            description="The hours at the bottom of this list are the transition plan. The ones at the top are the deal risk."
          />
          <CardBody>
            <BarChart
              data={difficultyBars}
              label="Owner hours per week by how hard the work is to transfer"
              monochrome={false}
              footer={
                <p className="text-2xs text-ink-faint">
                  {formatNumber(owner.delegableWithin90DaysHours, { decimals: 1 })}{' '}
                  hours a week could move inside 90 days with documentation
                  alone.
                </p>
              }
            />
          </CardBody>
        </Card>
      ) : null}

      <Card>
        <CardHeader
          title="What only you do"
          description="Built from the task inventory in the interview. Hours, what breaks if it stops, and who could take it."
          actions={
            owner.totalTaskHoursPerWeek !== null ? (
              <span className="text-xs text-ink-muted">
                <span data-numeric="">
                  {formatNumber(owner.totalTaskHoursPerWeek, { decimals: 1 })}
                </span>{' '}
                hrs/week inventoried
              </span>
            ) : null
          }
        />
        <CardBody padding="none">
          {owner.tasks.length === 0 ? (
            <div className="px-5 py-4">
              <EmptyState
                bare
                size="sm"
                title="No task inventory yet"
                description="The interview builds this list one job at a time. Each entry records the hours, what happens if it stops for two weeks, and who could take it over."
              />
            </div>
          ) : (
            <Table density="compact" caption="Owner task inventory">
              <ThRow>
                <Th>What only you do</Th>
                <Th numeric align="right">
                  Hrs/week
                </Th>
                <Th>If it stops</Th>
                <Th>Who could take it</Th>
                <Th>Handover</Th>
              </ThRow>
              <TBody>
                {owner.tasks.map((task) => (
                  <TaskRow key={task.entityId} task={task} />
                ))}
              </TBody>
            </Table>
          )}
        </CardBody>
      </Card>
    </Stack>
  );
}

function TaskRow({ task }: { task: OwnerTask }) {
  return (
    <Tr>
      <Td>
        <span className="text-sm text-ink-strong">{task.name}</span>
        {task.category ? (
          <span className="block text-2xs text-ink-faint">
            {task.category.replace(/_/g, ' ')}
          </span>
        ) : null}
        {task.documented === false ? (
          <span className="block text-2xs text-caution">
            Not written down anywhere
          </span>
        ) : null}
      </Td>
      <Td numeric align="right">
        {task.hoursPerWeek === null
          ? UNKNOWN_DISPLAY
          : formatNumber(task.hoursPerWeek, { decimals: 1 })}
      </Td>
      <Td muted>
        {task.criticality
          ? TASK_CRITICALITY_LABEL[task.criticality]
          : UNKNOWN_DISPLAY}
      </Td>
      <Td muted>
        {task.successorRole ??
          (task.delegability
            ? TASK_DELEGABILITY_LABEL[task.delegability]
            : UNKNOWN_DISPLAY)}
      </Td>
      <Td>
        {task.difficulty === null ? (
          <span className="text-xs text-ink-faint">{UNKNOWN_DISPLAY}</span>
        ) : (
          <Badge tone={difficultyTone(task.difficulty)} size="sm">
            {DIFFICULTY_LABEL[task.difficulty]}
          </Badge>
        )}
      </Td>
    </Tr>
  );
}
