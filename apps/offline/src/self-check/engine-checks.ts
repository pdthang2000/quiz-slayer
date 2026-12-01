import { TagName } from '@quizslayer/domain/card-library/tag-name';
import { checkTimeZone, LocalDate } from '@quizslayer/domain/daily-practice/local-date';
import { check, type CheckResult } from './types';

// The JavaScript features the domain relies on, checked on the phone's engine (Hermes).
// TAG-01 and DP-05 run the real domain code from @quizslayer/domain (ADR-015).

/** TAG-01: true when TagName accepts the name. */
function tagAccepted(name: string): boolean {
  try {
    TagName.create(name);
    return true;
  } catch {
    return false;
  }
}

const localDate = (instant: Date, timeZone: string) => LocalDate.of(instant, timeZone).value;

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
    check('Unicode regex \\p{L} \\p{M} \\p{Nd}', 'TAG-01 (TagName)', () =>
      same(
        ['động vật', '学生', 'HSK 4', 'CN_Vocab-10', '٣', '①', 'CN.Vocab', '#Dog'].map(tagAccepted),
        [true, true, true, true, true, false, false, false],
      ),
    ),
    check('Whitespace collapse', 'TAG-01', () =>
      same(' pit    bull '.trim().replace(/\s+/gu, ' '), 'pit bull'),
    ),
    check('Intl time zone day', 'DP-05 (LocalDate), ADR-013', () => {
      const at = new Date('2026-11-28T18:30:00Z');
      return same(
        [localDate(at, 'Asia/Ho_Chi_Minh'), localDate(at, 'America/Los_Angeles'), localDate(at, 'UTC')],
        ['2026-11-29', '2026-11-28', '2026-11-28'],
      );
    }),
    check('Unknown zone is refused', 'DP-05 (checkTimeZone)', () => {
      try {
        checkTimeZone('Mars/Olympus_Mons');
        return { ok: false, detail: 'no error for an unknown zone' };
      } catch (e) {
        const code = (e as { code?: string }).code;
        return { ok: code === 'InvalidTimeZone', detail: `threw ${code ?? (e as Error).name}` };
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
