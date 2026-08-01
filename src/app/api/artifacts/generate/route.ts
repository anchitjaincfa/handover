import { z } from 'zod';

import {
  generateSection,
  generationAvailability,
  getArtifact,
  getVersionDetail,
  loadGenerationPacket,
  requireOrgContext,
} from '@/features/artifacts';

/**
 * Write one section.
 *
 * One section per request, on purpose. The section is committed before the
 * response returns, so a ten-section playbook is ten authenticated requests
 * and nine of them surviving a failure on the tenth. There is no queue and no
 * detached job — there could not be, because there is no service-role key.
 */
export const runtime = 'nodejs';
export const maxDuration = 60;

const bodySchema = z.object({
  artifactId: z.string().uuid(),
  versionId: z.string().uuid(),
  sectionKey: z.string().min(1).max(64),
  personaId: z.string().max(64).nullish(),
  subjectEntityId: z.string().uuid().nullish(),
  instruction: z.string().max(1_000).nullish(),
});

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

export async function POST(request: Request): Promise<Response> {
  const availability = generationAvailability();

  // Branch before constructing a model, never after.
  if (!availability.enabled) {
    return json({ ok: false, error: availability.reason }, 503);
  }

  let parsed: z.infer<typeof bodySchema>;

  try {
    parsed = bodySchema.parse(await request.json());
  } catch {
    return json({ ok: false, error: 'That request was not understood.' }, 400);
  }

  let context;

  try {
    context = await requireOrgContext();
  } catch {
    return json({ ok: false, error: 'Sign in again to keep writing.' }, 401);
  }

  if (!context.canWrite) {
    return json(
      { ok: false, error: 'You do not have permission to write here.' },
      403,
    );
  }

  const artifact = await getArtifact(context.orgId, parsed.artifactId);

  if (!artifact) {
    return json({ ok: false, error: 'That document was not found.' }, 404);
  }

  const versionDetail = await getVersionDetail(
    context.orgId,
    parsed.artifactId,
    parsed.versionId,
  );

  if (!versionDetail) {
    return json({ ok: false, error: 'That version was not found.' }, 404);
  }

  // A finished version is immutable. Changes go into a new one.
  if (
    versionDetail.version.reviewState === 'approved' ||
    versionDetail.version.reviewState === 'disclosed' ||
    versionDetail.version.reviewState === 'superseded'
  ) {
    return json(
      {
        ok: false,
        error:
          'This version is finished. Start a new version before rewriting it.',
      },
      409,
    );
  }

  const packet = await loadGenerationPacket({
    orgId: context.orgId,
    orgName: context.orgName,
    disclosureStage: artifact.disclosureStage,
    snapshotId: versionDetail.version.snapshotId,
  });

  const result = await generateSection({
    orgId: context.orgId,
    userId: context.userId,
    artifact,
    versionId: parsed.versionId,
    sectionKey: parsed.sectionKey,
    packet,
    personaId: parsed.personaId ?? null,
    subjectEntityId: parsed.subjectEntityId ?? null,
    instruction: parsed.instruction ?? null,
  });

  if (!result.ok) {
    return json({ ok: false, error: result.error }, 502);
  }

  return json(
    {
      ok: true,
      sectionKey: result.sectionKey,
      title: result.title,
      claimCount: result.provenance.length,
      assumptionCount: result.provenance.filter(
        (citation) => citation.kind === 'assumption',
      ).length,
      redactions: result.redactions,
      warnings: result.warnings,
    },
    200,
  );
}
