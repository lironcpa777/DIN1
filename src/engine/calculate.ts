import { ONE, ZERO, add, divInt, frac, pctText as pct, sub, toNumber, type Fraction } from './fraction';
import type { CalcInput, CalcResult, CircleState, Family, GrandparentKey, Heir, Person, Spouse, Step } from './types';

export const GRANDPARENT_NAMES: Record<GrandparentKey, string> = {
  mgm: 'סבתא מצד אמא',
  mgf: 'סבא מצד אמא',
  pgm: 'סבתא מצד אבא',
  pgf: 'סבא מצד אבא',
};

export const GRANDPARENT_KEYS: GrandparentKey[] = ['mgm', 'mgf', 'pgm', 'pgf'];

/** המוריש חי עם מישהו בלי חתונה, אבל עוד היה נשוי לאדם אחר: בן הזוג מהנישואים הוא היורש */
export const isLegalSpouse = (s: Spouse): boolean => s.status === 'commonLaw' && s.otherMarriage === 'deceased';

export const spouseInherits = (s: Spouse): boolean => s.status === 'married' || (s.status === 'commonLaw' && s.otherMarriage !== 'survivor');

export const spouseName = (s: Spouse): string => (isLegalSpouse(s) ? 'בן/בת הזוג מהנישואים' : 'בן/בת הזוג');

/** יש מי שיורש דרך האדם הזה: הוא חי, או שנשאר לו צאצא חי */
export const hasLine = (p: Person): boolean => p.alive || p.children.some(hasLine);

const parentHeads = (f: Family): Person[] => [
  { id: 'mother', name: 'אמא', alive: f.motherAlive, children: [...f.fullSiblings, ...f.maternalHalf] },
  { id: 'father', name: 'אבא', alive: f.fatherAlive, children: [...f.fullSiblings, ...f.paternalHalf] },
];

const grandparentHeads = (f: Family): Person[] =>
  GRANDPARENT_KEYS.map((key) => ({
    id: key,
    name: GRANDPARENT_NAMES[key],
    alive: f.grandparentsAlive[key],
    children: [...(key.startsWith('m') ? f.maternalUncles : f.paternalUncles), ...f.halfUncles[key]],
  }));

const names = (people: Person[]) => people.map((p) => p.name).join(', ');

interface Distribution {
  shares: Map<string, { name: string; share: Fraction; via: string[] }>;
  flow: Map<string, Fraction>;
  edges: Set<string>;
}

const emptyDistribution = (): Distribution => ({ shares: new Map(), flow: new Map(), edges: new Set() });

/** סעיפים 13 ו-14(א)-(ב): חלוקה שווה בין ראשי הגזע, וצאצאים נכנסים במקום מי שנפטר */
function distribute(heads: Person[], pool: Fraction, steps: Step[]): Distribution {
  const out = emptyDistribution();

  const give = (p: Person, share: Fraction, via: string | null) => {
    out.flow.set(p.id, add(out.flow.get(p.id) ?? ZERO, share));
    if (p.alive) {
      const prev = out.shares.get(p.id);
      const route = prev?.via ?? [];
      out.shares.set(p.id, {
        name: p.name,
        share: add(prev?.share ?? ZERO, share),
        via: via && !route.includes(via) ? [...route, via] : route,
      });
      return;
    }
    const heirs = p.children.filter(hasLine);
    const each = divInt(share, heirs.length);
    steps.push({
      text: `${p.name} כבר לא בחיים. את החלק הזה (${pct(share)}) מקבלים הילדים: ${names(heirs)}${heirs.length > 1 ? `, ${pct(each)} לכל אחד` : ''}.`,
      law: '14(א)-(ב)',
    });
    for (const child of heirs) {
      out.edges.add(`${p.id}>${child.id}`);
      give(child, each, p.name);
    }
  };

  const live = heads.filter(hasLine);
  for (const head of live) give(head, divInt(pool, live.length), null);
  return out;
}

export function calculate(input: CalcInput): CalcResult {
  const { estate, spouse, family } = input;
  const steps: Step[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];

  // ---------- סכומים ----------
  const legalSpouse = isLegalSpouse(spouse);
  const hasSpouse = spouseInherits(spouse);
  const apartment = (estate.apartmentValue * estate.apartmentPercent) / 100;
  // בלי בן זוג המיטלטלין הם חלק רגיל מהעיזבון
  // בן זוג מהנישואים שכבר לא חי עם המוריש: אין משק בית משותף
  const chattels = hasSpouse && !legalSpouse ? estate.chattels : 0;
  const rest = estate.total - apartment - chattels;
  if (estate.apartmentPercent > 100) errors.push('אי אפשר להחזיק ביותר מ-100% מהדירה.');
  if (rest < -0.005) {
    errors.push('הסכומים לא מסתדרים: הדירה ודברי הבית שווים יותר מכל הרכוש. כדאי להגדיל את "שווי כל הרכוש".');
  }

  // ---------- המעגלים ----------
  const parents = parentHeads(family);
  const grandparents = grandparentHeads(family);
  const livingParents = parents.filter((p) => p.alive);
  const livingGrandparents = grandparents.filter((p) => p.alive);
  const in1 = family.children.some(hasLine);
  const in2 = parents.some(hasLine);
  const in3 = grandparents.some(hasLine);

  const childrenWithoutLine = family.children.filter((c) => !hasLine(c));
  if (childrenWithoutLine.length > 0) {
    steps.push({
      text: `${names(childrenWithoutLine)}: כבר לא בחיים ואין ילדים שיקבלו במקום. לכן לא סופרים את הענף הזה.`,
      law: '14(א)',
    });
  }

  let spouseRest = ZERO;
  let apartmentAllToSpouse = false;
  let spouseWhy = '';
  let active: 1 | 2 | 3 | 'none' = in1 ? 1 : in2 ? 2 : in3 ? 3 : 'none';
  /** כשיש בן זוג והורים או סבים בחיים, רק הם יורשים ואין חליפים (סיפא של 14(א)) */
  let livingHeadsOnly: Person[] | null = null;

  if (spouse.status === 'commonLaw' && spouse.otherMarriage === 'survivor') {
    warnings.push('מי שנשאר בחיים עוד היה נשוי למישהו אחר. במצב כזה החוק לא נותן ירושה אוטומטית למי שחיו יחד בלי חתונה (סעיף 55), ולכן חישבנו כאילו אין בן זוג.');
  }
  if (legalSpouse) {
    warnings.push(
      'מי שנפטר עוד היה נשוי למישהו אחר. לכן מי שחי איתו בלי חתונה לא יורש בלי צוואה (סעיף 55), ומי שנשוי לו רשמית יורש (סעיף 11). חישבנו שבני הזוג מהנישואים כבר לא גרו יחד. כשיש סרבנות גט או פירוד ארוך היו גם דעות אחרות, וכדאי לשאול עורך דין.',
    );
  }
  if (spouse.status === 'commonLaw' && spouse.otherMarriage === 'none' && spouse.noInheritAgreement) {
    warnings.push(
      'בני הזוג חתמו על הסכם שלא יירשו זה את זה. השופטים חלוקים אם הסכם כזה מספיק, או שצריך צוואה. חישבנו כאילו ההסכם לא משנה את הירושה. כדי להיות בטוחים, עושים צוואה.',
    );
  }

  if (hasSpouse) {
    if (legalSpouse) {
      steps.push({ text: 'מי שנפטר עוד היה נשוי רשמית. לכן יורש מי שנשוי לו, ולא מי שחי איתו בלי חתונה.', law: '11, 55' });
    } else if (spouse.status === 'commonLaw') {
      steps.push({ text: 'חיו יחד בלי חתונה: החוק נותן להם מה שזוג נשוי היה מקבל.', law: '55' });
    }
    if (chattels > 0) {
      steps.push({ text: 'קודם כול, דברי הבית והרכב המשפחתי הולכים לבן/בת הזוג.', law: '11(א) רישא' });
    }

    if (in1 || livingParents.length > 0) {
      spouseRest = frac(1, 2);
      spouseWhy = 'כשיש ילדים, נכדים או הורים, בן/בת הזוג מקבל/ת חצי (סעיף 11(א)(1)).';
      steps.push({ text: 'יש ילדים, נכדים או הורים: חצי לבן/בת הזוג, וחצי להם.', law: '11(א)(1)' });
      if (!in1) {
        livingHeadsOnly = livingParents;
        if (parents.some((p) => !p.alive && hasLine(p))) {
          steps.push({
            text: 'כלל מיוחד: כשיש בן זוג וגם הורה בחיים, האחים לא מקבלים במקום ההורה שנפטר. ההורה שבחיים מקבל את כל החצי.',
            law: '14(א) סיפא',
          });
        }
      }
    } else if (in2 || livingGrandparents.length > 0) {
      spouseRest = frac(2, 3);
      spouseWhy = 'כשאין ילדים ואין הורים, אבל יש אחים, אחיינים או סבים, בן/בת הזוג מקבל/ת שני שלישים (סעיף 11(א)(2)).';
      steps.push({ text: 'אין ילדים ואין הורים, אבל יש אחים, אחיינים או סבים: שני שלישים לבן/בת הזוג, ושליש להם.', law: '11(א)(2)' });
      if (spouse.threeYearsAndHome && !legalSpouse) {
        apartmentAllToSpouse = true;
        spouseWhy += ' ובנוסף, את כל החלק בדירה, כי היו זוג 3 שנים או יותר וגרו בה ביחד.';
        if (apartment > 0) {
          steps.push({ text: 'היו זוג 3 שנים או יותר וגרו יחד בדירה: כל החלק בדירה עובר לבן/בת הזוג.', law: '11(א)(2)' });
        }
      }
      if (!in2) {
        livingHeadsOnly = livingGrandparents;
        steps.push({ text: 'השליש מתחלק רק בין הסבים והסבתות שבחיים. כשיש בן זוג, דודים לא מקבלים במקומם.', law: '14(א) סיפא' });
      } else if (livingGrandparents.length > 0) {
        warnings.push(
          'יש בן זוג, אחים וגם סבים בחיים. כאן החוק לא ברור עד הסוף (סעיף 14(א)). חישבנו שהאחים מקבלים ולא הסבים, כי הם קרובים יותר. כדאי לשאול עורך דין.',
        );
      }
    } else {
      spouseRest = ONE;
      apartmentAllToSpouse = true;
      active = 'none';
      spouseWhy = 'אין ילדים, הורים, אחים, אחיינים או סבים, ולכן בן/בת הזוג מקבל/ת הכול (סעיף 11(ב)).';
      steps.push({ text: `בן/בת הזוג מקבל/ת את הכול.${in3 ? ' דודים ובני דודים לא מקבלים כשיש בן זוג.' : ''}`, law: '11(ב)' });
    }

    if (in1 && livingParents.length + livingGrandparents.length > 0 && family.children.some((c) => !c.alive && hasLine(c))) {
      warnings.push(
        'יש בן זוג, הורה או סבא בחיים, וגם נכדים שמקבלים במקום ילד שנפטר. חישבנו שהנכדים מקבלים, אבל הניסוח בחוק לא חד (סעיף 14(א)). כדאי לוודא עם עורך דין.',
      );
    }
  }

  // ---------- חלוקה בין הקרובים ----------
  const pool = sub(ONE, spouseRest);
  let dist = emptyDistribution();

  if (active !== 'none') {
    const heads = livingHeadsOnly ?? { 1: family.children, 2: parents, 3: grandparents }[active];
    const live = heads.filter(hasLine);
    const title = { 1: 'הילדים והנכדים', 2: 'ההורים והאחים', 3: 'הסבים והדודים' }[active];
    const excludesOthers = (active === 1 && (in2 || in3)) || (active === 2 && in3);
    steps.push({
      text: `מחפשים את המעגל הקרוב ביותר שיש בו מישהו: ${title}.${excludesOthers ? ' מי שרחוק יותר לא מקבל.' : ''}`,
      law: '12',
    });

    const deadEnds = active === 1 || livingHeadsOnly ? [] : heads.filter((h) => !hasLine(h));
    if (deadEnds.length > 0) {
      steps.push({
        text: `"מבוי סתום" אצל ${names(deadEnds)}: כבר לא בחיים, ואין ילדים אחרים שיקבלו במקום. החלק הזה נשאר באותו מעגל ועובר לאחרים בו.`,
        law: '12-14',
      });
    }
    steps.push({
      text:
        live.length > 1
          ? `מחלקים ${pct(pool)} שווה בשווה בין ${live.length} ענפים (${names(live)}): ${pct(divInt(pool, live.length))} לכל ענף.`
          : `יש רק ענף אחד: ${names(live)}, ולכן הוא מקבל ${pct(pool)}.`,
      law: '13',
    });
    dist = distribute(heads, pool, steps);
  }

  // ---------- יורשים ----------
  const heirs: Heir[] = [];
  const addHeir = (id: string, name: string, circle: Heir['circle'], restShare: Fraction, apartmentShare: Fraction, own: number, why: string) => {
    const a = apartment * toNumber(apartmentShare);
    const r = rest * toNumber(restShare);
    heirs.push({ id, name, circle, restShare, apartmentShare, chattels: own, apartment: a, rest: r, total: own + a + r, why });
  };

  if (hasSpouse) {
    addHeir('spouse', spouseName(spouse), 0, spouseRest, apartmentAllToSpouse ? ONE : spouseRest, chattels, spouseWhy);
  }
  if (active !== 'none') {
    for (const [id, h] of dist.shares) {
      const why =
        h.via.length > 0
          ? `מקבל/ת במקום ${h.via.join(' ובמקום ')}, שכבר לא בחיים (סעיף 14).`
          : `נמצא/ת במעגל הקרוב ביותר, ומקבל/ת חלק שווה לשאר הענפים (סעיפים 12-13).`;
      addHeir(id, h.name, active, h.share, apartmentAllToSpouse ? ZERO : h.share, 0, why);
    }
  }
  if (heirs.length === 0) {
    steps.push({ text: 'אין בן זוג ואין אף קרוב בשלושת המעגלים: הרכוש עובר למדינה.', law: '17' });
    addHeir('state', 'מדינת ישראל', 'state', ONE, ONE, 0, 'כשאין אף יורש, הרכוש עובר למדינה (סעיף 17).');
  }

  // ---------- כתובה ----------
  let ketubah: CalcResult['ketubah'] = null;
  const spouseHeir = heirs.find((h) => h.id === 'spouse');
  if ((spouse.status === 'married' || legalSpouse) && spouseHeir && estate.ketubah > 0 && errors.length === 0) {
    const inheritance = spouseHeir.total;
    const paid = Math.min(estate.ketubah, estate.total);
    const exceedsShare = paid > inheritance + 1e-9;
    if (exceedsShare) {
      const others = heirs.filter((h) => h !== spouseHeir);
      const othersTotal = others.reduce((s, h) => s + h.total, 0);
      for (const h of others) h.total *= (estate.total - paid) / othersTotal;
      spouseHeir.total = paid;
      steps.push({
        text: 'הכתובה גדולה מהחלק בירושה. הכתובה היא חוב, וחוב משלמים קודם. מה שנשאר מתחלק בין האחרים.',
        law: '11(ג), 104(א)(3)',
      });
    } else {
      steps.push({ text: 'הכתובה נספרת בתוך החלק של האישה. היא לא מקבלת גם וגם.', law: '11(ג)' });
    }
    ketubah = { requested: estate.ketubah, inheritance, paid, exceedsShare, exceedsEstate: estate.ketubah > estate.total };
  }

  // ---------- משפט סיכום ----------
  const summarize = (): string => {
    if (heirs[0]!.circle === 'state') return 'לא סומן אף קרוב שיורש. אם באמת אין אף אחד כזה, הרכוש עובר למדינה.';
    if (!hasSpouse) {
      if (active === 1) return 'אין בן או בת זוג, ולכן הילדים מקבלים הכול ומתחלקים שווה בשווה. במקום ילד שנפטר מקבלים הילדים שלו.';
      if (active === 2) return 'אין בן זוג ואין ילדים, ולכן הרכוש עובר להורים. במקום הורה שנפטר מקבלים הילדים שלו, כלומר האחים.';
      return 'אין בן זוג, ילדים, הורים או אחים. הרכוש עובר לסבים ולסבתות. במקום מי שנפטר מקבלים הילדים שלו, כלומר הדודים.';
    }
    if (active === 'none') return 'אין ילדים, הורים, אחים או סבים, ולכן בן או בת הזוג מקבלים הכול.';
    if (active === 1) return 'בן או בת הזוג מקבלים חצי. הילדים מתחלקים בחצי השני.';
    if (livingParents.length > 0) return `אין ילדים. בן או בת הזוג מקבלים חצי, ו${livingParents.length > 1 ? 'ההורים מתחלקים בחצי השני' : 'ההורה שבחיים מקבל את החצי השני'}.`;
    const flat = apartmentAllToSpouse && apartment > 0 ? 'את כל החלק בדירה, ועוד שני שלישים מהשאר' : 'שני שלישים';
    return `אין ילדים ואין הורים. בן או בת הזוג מקבלים ${flat}. ${active === 2 ? 'האחים והאחיינים' : 'הסבים והסבתות'} מקבלים את השליש שנשאר.`;
  };

  // ---------- מצב המעגלים ----------
  const circle = (n: 1 | 2 | 3, present: boolean): CircleState => {
    if (active === n) return { status: 'inherits', reason: `מקבלים ${pct(pool)}` };
    if (!present) return { status: 'empty', reason: 'אין כאן אף אחד' };
    return { status: 'excluded', reason: active === 'none' ? 'בן/בת הזוג מקבל/ת הכול' : `מעגל ${active} קרוב יותר` };
  };

  return {
    heirs,
    summary: summarize(),
    steps,
    warnings,
    errors,
    circles: { 1: circle(1, in1), 2: circle(2, in2), 3: circle(3, in3) },
    flow: dist.flow,
    flowEdges: dist.edges,
    amounts: { total: estate.total, apartment, chattels, rest },
    hasSpouse,
    legalSpouse,
    apartmentAllToSpouse,
    ketubah,
  };
}
