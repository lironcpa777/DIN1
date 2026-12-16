import type { Fraction } from './fraction';

export interface Person {
  id: string;
  name: string;
  /** false = נפטר/ה לפני המוריש */
  alive: boolean;
  children: Person[];
}

export type GrandparentKey = 'mgm' | 'mgf' | 'pgm' | 'pgf';

export interface Family {
  children: Person[];
  motherAlive: boolean;
  fatherAlive: boolean;
  fullSiblings: Person[];
  maternalHalf: Person[];
  paternalHalf: Person[];
  grandparentsAlive: Record<GrandparentKey, boolean>;
  /** ילדים משותפים של שני הסבים מאותו צד */
  maternalUncles: Person[];
  paternalUncles: Person[];
  /** ילדים של סב או סבתא אחד בלבד */
  halfUncles: Record<GrandparentKey, Person[]>;
}

export interface Spouse {
  status: 'none' | 'married' | 'commonLaw';
  /** סעיף 55, רק לזוג בלי חתונה: מי מהם עוד היה נשוי לאדם אחר בשעת המוות */
  otherMarriage: 'none' | 'deceased' | 'survivor';
  /** זוג בלי חתונה שחתם על הסכם (לא צוואה) שלא יירשו זה את זה */
  noInheritAgreement: boolean;
  /** סעיף 11(א)(2): 3 שנים או יותר, וגר/ה עם המוריש בדירה ערב המוות */
  threeYearsAndHome: boolean;
}

export interface Estate {
  /** כל העיזבון, כולל חלק המוריש בדירה והמיטלטלין */
  total: number;
  apartmentValue: number;
  /** חלק המוריש בדירה, באחוזים */
  apartmentPercent: number;
  chattels: number;
  ketubah: number;
  unit: 'coins' | 'ils';
}

export interface CalcInput {
  estate: Estate;
  spouse: Spouse;
  family: Family;
}

export interface Step {
  text: string;
  law?: string;
}

export type HeirCircle = 0 | 1 | 2 | 3 | 'state';

export interface Heir {
  id: string;
  name: string;
  circle: HeirCircle;
  /** חלק מיתרת העיזבון */
  restShare: Fraction;
  /** חלק מתוך חלקו של המוריש בדירה */
  apartmentShare: Fraction;
  chattels: number;
  apartment: number;
  rest: number;
  /** סכום סופי, כולל כתובה שנגבתה */
  total: number;
  why: string;
}

export interface KetubahResult {
  requested: number;
  /** מה שבן הזוג היה מקבל בירושה בלי כתובה */
  inheritance: number;
  paid: number;
  exceedsShare: boolean;
  exceedsEstate: boolean;
}

export interface CircleState {
  status: 'inherits' | 'excluded' | 'empty';
  reason: string;
}

export interface CalcResult {
  heirs: Heir[];
  /** משפט אחד בשפה פשוטה שמסביר את התוצאה */
  summary: string;
  steps: Step[];
  warnings: string[];
  errors: string[];
  circles: Record<1 | 2 | 3, CircleState>;
  /** החלק מיתרת העיזבון שעובר דרך כל אדם, כולל ראשי גזע שנפטרו */
  flow: Map<string, Fraction>;
  /** קשרי "הורה>ילד" שהירושה ירדה דרכם */
  flowEdges: Set<string>;
  amounts: { total: number; apartment: number; chattels: number; rest: number };
  hasSpouse: boolean;
  /** היורש הוא בן הזוג מהנישואים, ולא מי שחי עם המוריש בלי חתונה */
  legalSpouse: boolean;
  apartmentAllToSpouse: boolean;
  ketubah: KetubahResult | null;
}
