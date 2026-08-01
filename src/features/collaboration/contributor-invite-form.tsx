import { Alert } from '@/components/ui';

export function ContributorInviteForm() {
  return (
    <Alert tone="caution" title="Contributor access is paused">
      Handover is finishing the database controls that limit a contributor to
      one section. New contribution links stay unavailable until those controls
      are in place. Use a collaborator invitation only for someone you trust to
      see the whole business.
    </Alert>
  );
}
