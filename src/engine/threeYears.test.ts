import { describe, expect, it } from 'vitest';
import { emptyInput, newPerson } from '../data/presets';
import { calculate } from './calculate';
import { threeYearRule } from './threeYears';
import type { CalcInput } from './types';

const run = (edit: (i: CalcInput) => void) => {
  const i = emptyInput();
  i.estate.total = 900_000;
  i.estate.apartmentValue = 600_000;
  i.spouse = { ...i.spouse, status: 'married', threeYearsAndHome: true };
  edit(i);
  return threeYearRule(i, calculate(i));
};
const parts = (r: ReturnType<typeof calculate>) => r.heirs.map((h) => [h.apartment, h.rest, h.total].map(Math.round));

describe('כלל 3 השנים', () => {
  it('מול אח: כל הדירה לבן הזוג, והאח מקבל רק שליש מהשאר', () => {
    const r = run((i) => (i.family.fullSiblings = [newPerson('אח')]))!;
    expect(r.status).toBe('applies');
    expect(parts(r.withRule!)).toEqual([[600_000, 200_000, 800_000], [0, 100_000, 100_000]]);
    expect(parts(r.withoutRule!)).toEqual([[400_000, 200_000, 600_000], [200_000, 100_000, 300_000]]);
  });
  it('פחות מ-3 שנים', () => {
    const r = run((i) => {
      i.spouse.threeYearsAndHome = false;
      i.family.fullSiblings = [newPerson('אח')];
    });
    expect(r!.status).toBe('years');
  });
  it('נכדים או הורה מבטלים את הכלל', () => {
    expect(run((i) => (i.family.children = [newPerson('בן', false, [newPerson('נכד')])]))!.status).toBe('close');
    expect(run((i) => (i.family.motherAlive = true))!.status).toBe('close');
  });
  it('בלי קרובים אחרים הכלל לא נחוץ', () => expect(run(() => {})!.status).toBe('alone'));
  it('לא מוצג בלי דירה, בלי בן זוג או כשיורש בן הזוג מהנישואים', () => {
    expect(run((i) => (i.estate.apartmentValue = 0))).toBeNull();
    expect(run((i) => (i.spouse.status = 'none'))).toBeNull();
    expect(run((i) => (i.spouse = { ...i.spouse, status: 'commonLaw', otherMarriage: 'deceased' }))).toBeNull();
  });
});
