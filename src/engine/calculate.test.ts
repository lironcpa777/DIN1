import { describe, expect, it } from 'vitest';
import { PRESETS, emptyInput, newPerson } from '../data/presets';
import { calculate } from './calculate';
import type { CalcInput, Person } from './types';

const run = (edit: (i: CalcInput) => void) => {
  const i = emptyInput();
  edit(i);
  return calculate(i);
};
const byName = (r: ReturnType<typeof calculate>) => Object.fromEntries(r.heirs.map((h) => [h.name, Math.round(h.total * 100) / 100]));
const preset = (id: string) => byName(calculate(PRESETS.find((p) => p.id === id)!.build()));

describe('הדוגמאות המוכנות', () => {
  it.each<[string, Record<string, number>]>([
    ['spouseChildren', { 'בן/בת הזוג': 500_000, 'ילד/ה 1': 250_000, 'ילד/ה 2': 250_000 }],
    ['deadEnd', { 'אח/ות מצד אבא': 1_000_000 }],
    ['halfSiblings', { 'אח/ות משני ההורים': 750_000, 'אח/ות מצד אבא': 250_000 }],
    ['grandchildren', { 'נכד/ה 1': 250_000, 'נכד/ה 2': 250_000, 'נכד/ה 3': 500_000 }],
    ['spouseSibling', { 'בן/בת הזוג': 400_000, 'אח/ות': 200_000 }],
    ['spouseParent', { 'בן/בת הזוג': 300_000, אמא: 300_000 }],
    ['spouseUncle', { 'בן/בת הזוג': 600_000 }],
    ['ketubah', { 'בן/בת הזוג': 500_000, 'ילד/ה 1': 500_000 }],
    ['apartmentGrandchildren', { 'בן/בת הזוג': 450_000, 'נכד/ה 1': 225_000, 'נכד/ה 2': 225_000 }],
    // דירה 1,200,000 + שני שלישים מ-1,800,000
    ['apartment', { 'בן/בת הזוג': 2_400_000, 'אח/ות 1': 300_000, 'אח/ות 2': 300_000 }],
  ])('%s', (id, expected) => expect(preset(id)).toEqual(expected));
});

describe('מעגל ראשון', () => {
  it('ילד שנפטר בלי צאצאים לא נספר כענף', () => {
    const r = run((i) => (i.family.children = [newPerson('א'), newPerson('ב', false)]));
    expect(byName(r)).toEqual({ א: 100 });
  });
  it('ילד שנפטר בלי צאצאים לא חוסם את המעגל השני', () => {
    const r = run((i) => {
      i.family.children = [newPerson('א', false)];
      i.family.motherAlive = true;
    });
    expect(byName(r)).toEqual({ אמא: 100 });
  });
  it('נין נכנס במקום נכד שנפטר', () => {
    const grandchild2 = newPerson('נכד2', false, [newPerson('נין')]);
    const r = run((i) => (i.family.children = [newPerson('א'), newPerson('ב', false, [newPerson('נכד1'), grandchild2])]));
    expect(byName(r)).toEqual({ א: 50, נכד1: 25, נין: 25 });
  });
});

describe('מעגל שני', () => {
  it('אם בחיים ואב שנפטר, בלי בן זוג: חלק האב יורד לאחים', () => {
    const r = run((i) => {
      i.family.motherAlive = true;
      i.family.fullSiblings = [newPerson('אח')];
      i.family.paternalHalf = [newPerson('חצי')];
    });
    expect(byName(r)).toEqual({ אמא: 50, אח: 25, חצי: 25 });
  });
  it('עם בן זוג ההורה החי מקבל את כל החצי והאחים לא (14(א) סיפא)', () => {
    const r = run((i) => {
      i.spouse.status = 'married';
      i.family.motherAlive = true;
      i.family.fullSiblings = [newPerson('אח')];
    });
    expect(byName(r)).toEqual({ 'בן/בת הזוג': 50, אמא: 50 });
  });
  it('אחיין נכנס במקום אח שנפטר', () => {
    const r = run((i) => (i.family.fullSiblings = [newPerson('אח'), newPerson('אחות', false, [newPerson('אחיין')])]));
    expect(byName(r)).toEqual({ אח: 50, אחיין: 50 });
  });
});

describe('מעגל שלישי', () => {
  it('דוד נכנס במקום שני הסבים שלו, לצד סב חי מהצד השני', () => {
    const r = run((i) => {
      i.family.grandparentsAlive.pgf = true;
      i.family.maternalUncles = [newPerson('דוד')];
    });
    expect(r.heirs.map((h) => [h.name, h.restShare.n, h.restShare.d])).toEqual([
      ['דוד', 2, 3],
      ['סבא מצד אבא', 1, 3],
    ]);
  });
  it('בן זוג, סב ודוד: השליש לסב החי בלבד', () => {
    const r = run((i) => {
      i.estate.total = 90;
      i.spouse.status = 'married';
      i.family.grandparentsAlive.pgf = true;
      i.family.maternalUncles = [newPerson('דוד')];
    });
    expect(byName(r)).toEqual({ 'בן/בת הזוג': 60, 'סבא מצד אבא': 30 });
  });
  it('אין אף יורש: המדינה', () => expect(byName(run(() => {}))).toEqual({ 'מדינת ישראל': 100 }));
});

describe('בן זוג, דירה וכתובה', () => {
  it('מול ילדים הדירה מתחלקת חצי-חצי גם אחרי 3 שנים', () => {
    const r = run((i) => {
      i.estate.apartmentValue = 80;
      i.spouse = { status: 'married', otherMarriage: 'none', noInheritAgreement: false, threeYearsAndHome: true };
      i.family.children = [newPerson('א')];
    });
    expect(r.apartmentAllToSpouse).toBe(false);
    expect(byName(r)).toEqual({ 'בן/בת הזוג': 50, א: 50 });
  });
  it('מיטלטלין קודם לבן הזוג', () => {
    const r = run((i) => {
      i.estate.chattels = 10;
      i.spouse.status = 'married';
      i.family.children = [newPerson('א')];
    });
    expect(byName(r)).toEqual({ 'בן/בת הזוג': 55, א: 45 });
  });
  it('כתובה גבוהה מחלק הירושה נגבית כחוב', () => {
    const r = run((i) => {
      i.estate.ketubah = 70;
      i.spouse.status = 'married';
      i.family.children = [newPerson('א'), newPerson('ב')];
    });
    expect(byName(r)).toEqual({ 'בן/בת הזוג': 70, א: 15, ב: 15 });
  });
  it('כתובה גבוהה מהעיזבון', () => {
    const r = run((i) => {
      i.estate.ketubah = 500;
      i.spouse.status = 'married';
      i.family.children = [newPerson('א')];
    });
    expect(byName(r)).toEqual({ 'בן/בת הזוג': 100, א: 0 });
  });
  it('סעיף 55 לא חל כשמי שנשאר בחיים נשוי לאדם אחר', () => {
    const r = run((i) => {
      i.spouse = { status: 'commonLaw', otherMarriage: 'survivor', noInheritAgreement: false, threeYearsAndHome: true };
      i.family.children = [newPerson('א')];
    });
    expect(byName(r)).toEqual({ א: 100 });
  });
  it('המוריש עוד נשוי לאחר: בן הזוג מהנישואים יורש, ולא הידוע בציבור', () => {
    const r = run((i) => {
      i.estate.apartmentValue = 50;
      i.estate.chattels = 10;
      i.spouse = { status: 'commonLaw', otherMarriage: 'deceased', noInheritAgreement: false, threeYearsAndHome: true };
      i.family.fullSiblings = [newPerson('א')];
    });
    expect(r.legalSpouse).toBe(true);
    // פרודים: בלי דברי הבית ובלי כל הדירה, רק שני שלישים
    expect(r.apartmentAllToSpouse).toBe(false);
    expect(byName(r)).toEqual({ 'בן/בת הזוג מהנישואים': 66.67, א: 33.33 });
    expect(r.warnings).toHaveLength(1);
  });
  it('הסכם שלא יורשים: מחשבים כרגיל ומזהירים', () => {
    const r = run((i) => {
      i.spouse = { ...i.spouse, status: 'commonLaw', noInheritAgreement: true };
      i.family.children = [newPerson('א')];
    });
    expect(byName(r)).toEqual({ 'בן/בת הזוג': 50, א: 50 });
    expect(r.warnings).toHaveLength(1);
  });
  it('דירה שחורגת מהעיזבון מחזירה שגיאה', () => {
    expect(run((i) => (i.estate.apartmentValue = 150)).errors).toHaveLength(1);
  });
});

describe('דוגמאות מוכרות', () => {
  it('נין בן 4 ימים יורש הכול, והאח לא מקבל דבר', () => {
    const r = run((i) => {
      i.family.children = [newPerson('ילד', false, [newPerson('נכד', false, [newPerson('נין')])])];
      i.family.fullSiblings = [newPerson('אח')];
    });
    expect(byName(r)).toEqual({ נין: 100 });
  });
  it('במבוי סתום סבים בחיים לא נכנסים לתמונה', () => {
    const r = run((i) => {
      i.family.paternalHalf = [newPerson('אח למחצה')];
      i.family.grandparentsAlive.mgm = true;
    });
    expect(byName(r)).toEqual({ 'אח למחצה': 100 });
  });
  it('עיזבון 200,000 וכתובה של מיליון, האלמנה לוקחת הכול', () => {
    const r = run((i) => {
      i.estate.total = 200_000;
      i.estate.ketubah = 1_000_000;
      i.spouse.status = 'married';
      i.family.children = [newPerson('ילד')];
    });
    expect(byName(r)).toEqual({ 'בן/בת הזוג': 200_000, ילד: 0 });
  });
  it('יונה וולך, ידוע בציבור מעל 3 שנים בדירתה ואחות', () => {
    const r = run((i) => {
      i.estate.total = 100;
      i.estate.apartmentValue = 100;
      i.spouse = { status: 'commonLaw', otherMarriage: 'none', noInheritAgreement: false, threeYearsAndHome: true };
      i.family.fullSiblings = [newPerson('אחות')];
    });
    expect(byName(r)).toEqual({ 'בן/בת הזוג': 100, אחות: 0 });
  });
});

it('סך החלוקה שווה תמיד לעיזבון (2,000 משפחות אקראיות)', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const people = (max: number, depth = 2): Person[] =>
    Array.from({ length: Math.floor(rnd() * (max + 1)) }, () => newPerson('x', rnd() > 0.5, depth ? people(2, depth - 1) : []));
  for (let k = 0; k < 2000; k++) {
    const r = run((i) => {
      i.estate = {
        total: 1000,
        apartmentValue: rnd() * 600,
        apartmentPercent: rnd() * 100,
        chattels: rnd() * 100,
        ketubah: rnd() > 0.5 ? rnd() * 1200 : 0,
        unit: 'ils',
      };
      i.spouse = { status: rnd() > 0.5 ? 'married' : 'none', otherMarriage: 'none', noInheritAgreement: false, threeYearsAndHome: rnd() > 0.5 };
      const f = i.family;
      f.children = rnd() > 0.6 ? people(3) : [];
      f.motherAlive = rnd() > 0.7;
      f.fatherAlive = rnd() > 0.7;
      f.fullSiblings = rnd() > 0.5 ? people(2) : [];
      f.maternalHalf = rnd() > 0.5 ? people(2) : [];
      f.grandparentsAlive.mgm = rnd() > 0.7;
      f.paternalUncles = people(2);
      f.halfUncles.mgf = people(1);
    });
    expect(r.heirs.reduce((s, h) => s + h.total, 0)).toBeCloseTo(1000, 6);
  }
});
