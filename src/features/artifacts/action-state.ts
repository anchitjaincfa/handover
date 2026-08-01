/** Serializable state shared by artifact forms and their Server Actions. */
export interface ArtifactActionState {
  ok: boolean;
  message: string | null;
}

export const EMPTY_ARTIFACT_STATE: ArtifactActionState = {
  ok: false,
  message: null,
};
