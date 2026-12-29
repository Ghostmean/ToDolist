export type ActionResult = { ok: true } | { error: string };

export function actionError(error: unknown): ActionResult {
  const message =
    error instanceof Error ? error.message : "Не удалось выполнить операцию";
  return { error: message };
}

export function dbError(message: string | undefined, fallback: string): ActionResult {
  return { error: message ?? fallback };
}
