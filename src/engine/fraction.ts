/** שבר מדויק, כדי ש-1/3 יישאר 1/3 ולא 0.333 */
export interface Fraction {
  n: number;
  d: number;
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

export const frac = (n: number, d = 1): Fraction => {
  const g = Math.abs(gcd(n, d)) || 1;
  return { n: n / g, d: d / g };
};

export const ZERO = frac(0);
export const ONE = frac(1);

export const add = (a: Fraction, b: Fraction) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Fraction, b: Fraction) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
export const divInt = (a: Fraction, k: number) => frac(a.n, a.d * k);
export const toNumber = (a: Fraction) => a.n / a.d;
export const fracText = (a: Fraction) => (a.d === 1 ? `${a.n}` : `${a.n}/${a.d}`);
export const pctText = (a: Fraction) => `${Math.round(toNumber(a) * 10000) / 100}%`;

const WORDS: Record<string, string> = {
  '1': 'הכול',
  '1/2': 'חצי',
  '1/3': 'שליש',
  '2/3': 'שני שלישים',
  '1/4': 'רבע',
  '3/4': 'שלושה רבעים',
  '1/5': 'חמישית',
  '1/6': 'שישית',
  '1/8': 'שמינית',
};
/** "חצי" במקום 1/2. מחזיר null כשאין מילה פשוטה */
export const fracWord = (a: Fraction): string | null => WORDS[fracText(a)] ?? null;
