export interface CommentActionResult {
  ok: boolean;
  message: string | null;
}

export const IDLE_COMMENT_RESULT: CommentActionResult = {
  ok: false,
  message: null,
};
