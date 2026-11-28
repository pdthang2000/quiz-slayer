import { check, type CheckResult } from './types';

// Phase O0: the JavaScript features the domain relies on, checked on the phone's engine (Hermes).
// The patterns and examples are copied from apps/api/src/*/domain on purpose: the domain has not
// moved to packages/ yet (plan-offline.md, O1), and the offline app must never import apps/api.

/** Copy of TAG-01's allowed characters (card-library/domain/tag-name.ts). */
const TAG_ALLOWED = /^[\p{L}\p{M}\p{Nd} _-]+$/u;

/** Copy of LocalDate.of (daily-practice/domain/local-date.ts), DP-05. */
function localDate(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function same(actual: unknown, expected: unknown): { ok: boolean; detail: string } {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  return { ok: a === e, detail: a === e ? a : `got ${a}, expected ${e}` };
}

export function runEngineChecks(): CheckResult[] {
  return [
    check('NFC normalize', 'CARD-05, TAG-01, DP-46, ADR-003', () =>
      same(
        ['Café'.normalize('NFC') === 'Café', 'động'.normalize('NFC')],
        [true, 'động'],
      ),
    ),
    check('Code point length', 'CARD-02, TAG-01, DP-46', () =>
      same([[...'学生😀'].length, [...'động vật'.normalize('NFC')].length], [3, 8]),
    ),
    check('Unicode regex \\p{L} \\p{M} \\p{Nd}', 'TAG-01', () =>
      same(
        ['động vật', '学生', 'HSK 4', 'CN_Vocab-10', '٣', '①', 'CN.Vocab', '#Dog'].map((s) =>
          TAG_ALLOWED.test(s),
        ),
        [true, true, true, true, true, false, false, false],
      ),
    ),
    check('Whitespace collapse', 'TAG-01', () =>
      same(' pit    bull '.trim().replace(/\s+/gu, ' '), 'pit bull'),
    ),
    check('Intl time zone day', 'DP-05, ADR-013', () => {
      const at = new Date('2026-11-28T18:30:00Z');
      return same(
        [localDate(at, 'Asia/Ho_Chi_Minh'), localDate(at, 'America/Los_Angeles'), localDate(at, 'UTC')],
        ['2026-11-29', '2026-11-28', '2026-11-28'],
      );
    }),
    check('Unknown zone is refused', 'DP-05 InvalidTimeZone', () => {
      try {
        new Intl.DateTimeFormat('en-CA', { timeZone: 'Mars/Olympus_Mons' });
        return { ok: false, detail: 'no error for an unknown zone' };
      } catch (e) {
        return { ok: e instanceof RangeError, detail: `threw ${(e as Error).name}` };
      }
    }),
    check("Phone's zone name", 'DP-05, ADR-013', () => {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      return {
        ok: typeof zone === 'string' && /^(UTC|[A-Za-z]+(\/[A-Za-z0-9_+-]+)+)$/.test(zone),
        detail: String(zone),
      };
    }),
    check('A–Z order (Intl.Collator)', 'READ-04, READ-06, ADR-016', () => {
      const collator = new Intl.Collator('und', { sensitivity: 'base' });
      return same(
        ['dog', 'động vật', 'apple', 'Animals', 'Ăn'].sort(collator.compare),
        // Accents ignored: "Ăn" = "an", a prefix of "animals", so it comes first.
        ['Ăn', 'Animals', 'apple', 'dog', 'động vật'],
      );
    }),
    check('Accent fold (NFD + marks)', 'READ-03, ADR-016', () =>
      // đ / Đ do not split under NFD: the SQLite fold() must map them by hand (ADR-016).
      same(
        ['Đà Nẵng', 'động vật'].map((s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()),
        ['đa nang', 'đong vat'],
      ),
    ),
    check('Unicode lower case', 'ADR-016 (SQLite lower() is ASCII only)', () =>
      same(['ĐÀ NẴNG'.toLowerCase(), 'HSK'.toLowerCase()], ['đà nẵng', 'hsk']),
    ),
  ];
}
