export interface AdvisorActionResult {
  ok: boolean;
  message: string | null;
}

export const IDLE_ADVISOR_RESULT: AdvisorActionResult = {
  ok: false,
  message: null,
};
