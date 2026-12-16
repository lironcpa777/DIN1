import { describe, expect, it } from 'vitest';
import { PRESETS } from '../data/presets';
import { calculate } from './calculate';
import { minorNotes } from './minors';

const result = (id: string) => calculate(PRESETS.find((p) => p.id === id)!.build());

describe('יורשים קטינים', () => {
  it('בלי קטינים אין הערות', () => expect(minorNotes(result('spouseChildren'), [])).toEqual([]));
  it('בן הזוג לא נחשב קטין', () => expect(minorNotes(result('spouseChildren'), ['spouse'])).toEqual([]));
  it('ילד קטין עם בן זוג: גם עסקה עם ההורה', () => {
    const r = result('spouseChildren');
    const notes = minorNotes(r, [r.heirs.find((h) => h.id !== 'spouse')!.id]);
    expect(notes.map((n) => n.law)).toContain('חוק הכשרות, סעיף 20(5)');
    expect(notes[0]!.text).toContain('אותו סכום');
  });
  it('הסכומים לא משתנים', () => {
    const r = result('grandchildren');
    const before = r.heirs.map((h) => h.total);
    minorNotes(r, r.heirs.map((h) => h.id));
    expect(r.heirs.map((h) => h.total)).toEqual(before);
  });
});
