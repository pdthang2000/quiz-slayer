/** One line of the Self-check screen (docs/offline/plan.md, Phase O0). */
export type CheckResult = {
  /** Short name shown on the screen. */
  id: string;
  /** The rule or ADR that depends on this feature. */
  rule: string;
  ok: boolean;
  /** What was measured, so a ✗ can be explained. */
  detail: string;
};

/** Runs one check; a thrown error counts as a failure and its message is the detail. */
export function check(id: string, rule: string, run: () => { ok: boolean; detail: string }): CheckResult {
  try {
    return { id, rule, ...run() };
  } catch (e) {
    return { id, rule, ok: false, detail: `threw: ${e instanceof Error ? e.message : String(e)}` };
  }
}

export async function checkAsync(
  id: string,
  rule: string,
  run: () => Promise<{ ok: boolean; detail: string }>,
): Promise<CheckResult> {
  try {
    return { id, rule, ...(await run()) };
  } catch (e) {
    return { id, rule, ok: false, detail: `threw: ${e instanceof Error ? e.message : String(e)}` };
  }
}
