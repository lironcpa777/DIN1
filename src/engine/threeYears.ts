import { calculate } from './calculate';
import { toNumber } from './fraction';
import type { CalcInput, CalcResult } from './types';

export interface ThreeYearRule {
  /** applies = חל, close = יש ילדים, נכדים או הורים, years = חסר תנאי ה-3 שנים והמגורים, alone = בן הזוג מקבל הכול ממילא */
  status: 'applies' | 'close' | 'years' | 'alone';
  withRule: CalcResult | null;
  withoutRule: CalcResult | null;
}

/** סעיף 11(א)(2) סיפא: האם בן הזוג מקבל את כל החלק בדירה, ומה היה קורה אחרת */
export function threeYearRule(input: CalcInput, result: CalcResult): ThreeYearRule | null {
  const spouse = result.heirs.find((h) => h.id === 'spouse');
  if (!spouse || result.legalSpouse || result.amounts.apartment <= 0 || result.errors.length > 0) return null;

  const share = toNumber(spouse.restShare);
  if (share === 1) return { status: 'alone', withRule: null, withoutRule: null };
  if (share === 0.5) return { status: 'close', withRule: null, withoutRule: null };

  const run = (threeYearsAndHome: boolean) => calculate({ ...input, spouse: { ...input.spouse, threeYearsAndHome } });
  return { status: result.apartmentAllToSpouse ? 'applies' : 'years', withRule: run(true), withoutRule: run(false) };
}
