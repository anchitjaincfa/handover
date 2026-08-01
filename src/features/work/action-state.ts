export interface WorkActionResult {
  ok: boolean;
  message: string | null;
}

export const IDLE_WORK_RESULT: WorkActionResult = {
  ok: false,
  message: null,
};
