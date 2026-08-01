import {
  Card,
  CardBody,
  LoadingBlock,
  PageContainer,
  Skeleton,
  Stack,
} from '@/components/ui';

export default function DashboardLoading() {
  return (
    <PageContainer>
      <Stack gap="lg">
        <div>
          <Skeleton width="18rem" height="1.75rem" shape="block" />
          <Skeleton className="mt-3" width="32rem" />
        </div>

        <Card>
          <CardBody padding="roomy">
            <LoadingBlock label="Loading your readiness score" lines={5} />
          </CardBody>
        </Card>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <Card>
            <CardBody padding="roomy">
              <LoadingBlock label="Loading the eight pillars" lines={8} />
            </CardBody>
          </Card>
          <Card>
            <CardBody padding="roomy">
              <LoadingBlock label="Loading your gaps" lines={8} />
            </CardBody>
          </Card>
        </div>
      </Stack>
    </PageContainer>
  );
}
