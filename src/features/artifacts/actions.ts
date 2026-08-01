'use server';

/**
 * Artifact mutations.
 *
 * Server Actions rather than route handlers, because these are ordinary form
 * submissions and they work without JavaScript. Generation is the exception —
 * it streams nothing but it does call a model, so it lives in a route handler
 * with the Node runtime and a duration cap.
 */

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import type {
  ArtifactReviewState,
  ArtifactType,
  SectionApprovalState,
} from '@/contracts/domain';
import { ARTIFACT_TYPE } from '@/contracts/domain';

import { requireOrgContext } from './org-context';
import {
  createArtifact,
  createVersionFrom,
  getArtifact,
  getVersionDetail,
  listSections,
  renameArtifact,
  saveSection,
  setArtifactStatus,
  setReviewState,
  setSectionApproval,
  touchArtifact,
} from './repository';
import { checkReviewTransition } from './review';
import { ARTIFACT_TEMPLATES } from './templates';
import { findDisclosureViolations, requiresAnonymity } from './teaser-guard';
import { buildIdentifierList } from './teaser-guard';
import { loadGenerationPacket } from './packet';

export interface ArtifactActionState {
  ok: boolean;
  message: string | null;
}

export const EMPTY_ARTIFACT_STATE: ArtifactActionState = {
  ok: false,
  message: null,
};

const ARTIFACT_TYPES = Object.values(ARTIFACT_TYPE) as ArtifactType[];

function isArtifactType(value: string): value is ArtifactType {
  return (ARTIFACT_TYPES as string[]).includes(value);
}

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------

export async function createArtifactAction(
  _previous: ArtifactActionState,
  formData: FormData,
): Promise<ArtifactActionState> {
  const type = String(formData.get('type') ?? '');
  const title = String(formData.get('title') ?? '').trim();
  const subjectEntityId = String(formData.get('subjectEntityId') ?? '').trim();
  const subjectName = String(formData.get('subjectName') ?? '').trim();

  if (!isArtifactType(type)) {
    return { ok: false, message: 'Pick a kind of document.' };
  }

  let artifactId: string;

  try {
    const context = await requireOrgContext();

    if (!context.canWrite) {
      return {
        ok: false,
        message: 'You do not have permission to create documents here.',
      };
    }

    const packet = await loadGenerationPacket({
      orgId: context.orgId,
      orgName: context.orgName,
    });

    const created = await createArtifact({
      orgId: context.orgId,
      userId: context.userId,
      type,
      title: title || undefined,
      subjectName: subjectName || null,
      snapshotId: packet.snapshotId,
    });

    // An SOP records the process it documents so the library can pair them up
    // again without a second table.
    if (type === 'sop' && subjectEntityId) {
      await saveSection({
        orgId: context.orgId,
        versionId: created.version.id,
        sectionKey: 'purpose_scope',
        markdown: `<!-- subject:${subjectEntityId} -->`,
        resetApproval: true,
      });
    }

    artifactId = created.artifact.id;
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error
          ? error.message
          : 'The document could not be created.',
    };
  }

  revalidatePath('/artifacts');
  redirect(`/artifacts/${artifactId}`);
}

// ---------------------------------------------------------------------------
// Edit
// ---------------------------------------------------------------------------

export async function saveSectionAction(
  _previous: ArtifactActionState,
  formData: FormData,
): Promise<ArtifactActionState> {
  const artifactId = String(formData.get('artifactId') ?? '');
  const versionId = String(formData.get('versionId') ?? '');
  const sectionKey = String(formData.get('sectionKey') ?? '');
  const markdown = String(formData.get('markdown') ?? '');

  if (!artifactId || !versionId || !sectionKey) {
    return { ok: false, message: 'That section could not be found.' };
  }

  try {
    const context = await requireOrgContext();

    if (!context.canWrite) {
      return { ok: false, message: 'You cannot edit this document.' };
    }

    const artifact = await getArtifact(context.orgId, artifactId);
    if (!artifact) return { ok: false, message: 'Document not found.' };

    // A hand-edit can put a name back into a teaser that generation stripped.
    if (requiresAnonymity(artifact.disclosureStage)) {
      const packet = await loadGenerationPacket({
        orgId: context.orgId,
        orgName: context.orgName,
      });

      const violations = findDisclosureViolations(
        markdown,
        buildIdentifierList(packet),
      );

      if (violations.length > 0) {
        const sample = [
          ...new Set(violations.map((violation) => violation.match)),
        ]
          .slice(0, 4)
          .join(', ');

        return {
          ok: false,
          message: `A teaser cannot name the business or anyone connected to it. Remove: ${sample}. Nothing was saved.`,
        };
      }
    }

    await saveSection({
      orgId: context.orgId,
      versionId,
      sectionKey,
      markdown,
      resetApproval: true,
    });

    await touchArtifact(context.orgId, artifactId);
    revalidatePath(`/artifacts/${artifactId}`);

    return { ok: true, message: 'Saved. This section is back to draft.' };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : 'It could not be saved.',
    };
  }
}

export async function setSectionApprovalAction(
  _previous: ArtifactActionState,
  formData: FormData,
): Promise<ArtifactActionState> {
  const artifactId = String(formData.get('artifactId') ?? '');
  const versionId = String(formData.get('versionId') ?? '');
  const sectionKey = String(formData.get('sectionKey') ?? '');
  const state = String(formData.get('state') ?? '') as SectionApprovalState;

  if (!['draft', 'reviewed', 'approved'].includes(state)) {
    return { ok: false, message: 'Unknown review state.' };
  }

  try {
    const context = await requireOrgContext();

    if (!context.canWrite) {
      return { ok: false, message: 'You cannot review this document.' };
    }

    await setSectionApproval({
      orgId: context.orgId,
      versionId,
      sectionKey,
      state,
    });

    revalidatePath(`/artifacts/${artifactId}`);

    return { ok: true, message: null };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : 'It could not be saved.',
    };
  }
}

// ---------------------------------------------------------------------------
// Review workflow
// ---------------------------------------------------------------------------

export async function setReviewStateAction(
  _previous: ArtifactActionState,
  formData: FormData,
): Promise<ArtifactActionState> {
  const artifactId = String(formData.get('artifactId') ?? '');
  const versionId = String(formData.get('versionId') ?? '');
  const to = String(formData.get('state') ?? '') as ArtifactReviewState;

  try {
    const context = await requireOrgContext();

    if (!context.canWrite) {
      return { ok: false, message: 'You cannot move this document along.' };
    }

    if (to === 'approved' && !context.canAdminister) {
      return {
        ok: false,
        message:
          'Only the owner of the business can approve a document for disclosure.',
      };
    }

    const detail = await getVersionDetail(context.orgId, artifactId, versionId);
    if (!detail) return { ok: false, message: 'That version was not found.' };

    let disclosureViolationCount = 0;

    if (requiresAnonymity(detail.artifact.disclosureStage)) {
      const packet = await loadGenerationPacket({
        orgId: context.orgId,
        orgName: context.orgName,
      });
      const identifiers = buildIdentifierList(packet);

      disclosureViolationCount = detail.sections.reduce(
        (total, section) =>
          total + findDisclosureViolations(section.markdown, identifiers).length,
        0,
      );
    }

    const gate = checkReviewTransition({
      from: detail.version.reviewState,
      to,
      sectionCount: detail.sections.length,
      approvedSectionCount: detail.sections.filter(
        (section) => section.approvalState === 'approved',
      ).length,
      emptySectionCount: detail.sections.filter(
        (section) => section.markdown.trim() === '',
      ).length,
      disclosureViolationCount,
    });

    if (!gate.allowed) {
      return { ok: false, message: gate.reason };
    }

    await setReviewState({ orgId: context.orgId, versionId, state: to });

    if (to === 'approved') {
      await setArtifactStatus({
        orgId: context.orgId,
        artifactId,
        status: 'approved',
      });
    } else if (to === 'cpa_review' || to === 'broker_review') {
      await setArtifactStatus({
        orgId: context.orgId,
        artifactId,
        status: 'in_review',
      });
    }

    revalidatePath(`/artifacts/${artifactId}`);
    revalidatePath('/artifacts');

    return { ok: true, message: 'Moved along.' };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : 'It could not be moved along.',
    };
  }
}

// ---------------------------------------------------------------------------
// Versions
// ---------------------------------------------------------------------------

export async function createVersionAction(
  _previous: ArtifactActionState,
  formData: FormData,
): Promise<ArtifactActionState> {
  const artifactId = String(formData.get('artifactId') ?? '');
  const fromVersionId = String(formData.get('fromVersionId') ?? '');
  const note = String(formData.get('note') ?? '').trim();
  const blank = String(formData.get('blank') ?? '') === '1';

  try {
    const context = await requireOrgContext();

    if (!context.canWrite) {
      return { ok: false, message: 'You cannot change this document.' };
    }

    const packet = await loadGenerationPacket({
      orgId: context.orgId,
      orgName: context.orgName,
    });

    await createVersionFrom({
      orgId: context.orgId,
      userId: context.userId,
      artifactId,
      fromVersionId,
      note: note || null,
      snapshotId: packet.snapshotId,
      blank,
    });

    await setArtifactStatus({
      orgId: context.orgId,
      artifactId,
      status: 'draft',
    });

    revalidatePath(`/artifacts/${artifactId}`);

    return {
      ok: true,
      message: 'New version started. The previous one is kept for the record.',
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error
          ? error.message
          : 'A new version could not be started.',
    };
  }
}

export async function renameArtifactAction(
  _previous: ArtifactActionState,
  formData: FormData,
): Promise<ArtifactActionState> {
  const artifactId = String(formData.get('artifactId') ?? '');
  const title = String(formData.get('title') ?? '').trim();

  if (title.length < 2) {
    return { ok: false, message: 'Give the document a name.' };
  }

  try {
    const context = await requireOrgContext();

    if (!context.canWrite) {
      return { ok: false, message: 'You cannot rename this document.' };
    }

    await renameArtifact({ orgId: context.orgId, artifactId, title });
    revalidatePath(`/artifacts/${artifactId}`);
    revalidatePath('/artifacts');

    return { ok: true, message: 'Renamed.' };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : 'It could not be renamed.',
    };
  }
}

export async function archiveArtifactAction(
  _previous: ArtifactActionState,
  formData: FormData,
): Promise<ArtifactActionState> {
  const artifactId = String(formData.get('artifactId') ?? '');

  try {
    const context = await requireOrgContext();

    if (!context.canAdminister) {
      return {
        ok: false,
        message: 'Only the owner of the business can archive a document.',
      };
    }

    await setArtifactStatus({
      orgId: context.orgId,
      artifactId,
      status: 'archived',
    });
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : 'It could not be archived.',
    };
  }

  revalidatePath('/artifacts');
  redirect('/artifacts');
}

/** Which sections a given artifact type still needs written. */
export async function outstandingSectionKeys(
  orgId: string,
  artifactType: ArtifactType,
  versionId: string,
): Promise<string[]> {
  const sections = await listSections(orgId, versionId);
  const written = new Set(
    sections
      .filter((section) => section.markdown.trim() !== '')
      .map((section) => section.sectionKey),
  );

  return ARTIFACT_TEMPLATES[artifactType].sections
    .map((section) => section.key)
    .filter((key) => !written.has(key));
}
