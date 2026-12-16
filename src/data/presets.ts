import type { CalcInput, Person } from '../engine/types';

let counter = 0;
export const newPerson = (name: string, alive = true, children: Person[] = []): Person => ({
  id: `p${++counter}`,
  name,
  alive,
  children,
});

export const emptyInput = (): CalcInput => ({
  estate: { total: 100, apartmentValue: 0, apartmentPercent: 100, chattels: 0, ketubah: 0, unit: 'coins' },
  spouse: { status: 'none', otherMarriage: 'none', noInheritAgreement: false, threeYearsAndHome: false },
  family: {
    children: [],
    motherAlive: false,
    fatherAlive: false,
    fullSiblings: [],
    maternalHalf: [],
    paternalHalf: [],
    grandparentsAlive: { mgm: false, mgf: false, pgm: false, pgf: false },
    maternalUncles: [],
    paternalUncles: [],
    halfUncles: { mgm: [], mgf: [], pgm: [], pgf: [] },
  },
});

export interface Preset {
  id: string;
  label: string;
  info: string;
  build: () => CalcInput;
}

const make = (total: number, edit: (i: CalcInput) => void) => () => {
  const i = emptyInput();
  i.estate.total = total;
  i.estate.unit = 'ils';
  edit(i);
  return i;
};

/** התחלה חדשה: סכום עגול, ובלי אף בן משפחה */
export const freshInput = make(1_000_000, () => {});

export const PRESETS: Preset[] = [
  {
    id: 'spouseChildren',
    label: 'בן זוג ושני ילדים',
    info: 'המקרה הנפוץ. חצי לבן הזוג, והילדים מתחלקים בחצי השני.',
    build: make(1_000_000, (i) => {
      i.spouse.status = 'married';
      i.family.children = [newPerson('ילד/ה 1'), newPerson('ילד/ה 2')];
    }),
  },
  {
    id: 'grandchildren',
    label: 'נכדים במקום ילדים',
    info: 'שני ילדים כבר לא בחיים. לאחד היו שני ילדים ולשני ילד אחד. מחלקים לפי ענפים ולא לפי מספר הנכדים, ולכן הנכד היחיד מקבל חצי.',
    build: make(1_000_000, (i) => {
      i.family.children = [
        newPerson('ילד/ה א', false, [newPerson('נכד/ה 1'), newPerson('נכד/ה 2')]),
        newPerson('ילד/ה ב', false, [newPerson('נכד/ה 3')]),
      ];
    }),
  },
  {
    id: 'spouseParent',
    label: 'בן זוג ואמא, בלי ילדים',
    info: 'הרבה אנשים מופתעים: בלי ילדים, בן הזוג לא מקבל הכול. אמא מקבלת חצי.',
    build: make(600_000, (i) => {
      i.spouse.status = 'married';
      i.family.motherAlive = true;
    }),
  },
  {
    id: 'spouseSibling',
    label: 'בן זוג ואח',
    info: 'אין ילדים ואין הורים. שני שלישים לבן הזוג ושליש לאח.',
    build: make(600_000, (i) => {
      i.spouse.status = 'married';
      i.family.fullSiblings = [newPerson('אח/ות')];
    }),
  },
  {
    id: 'apartment',
    label: 'בן זוג, אחים ודירה',
    info: 'היו יחד יותר מ-3 שנים וגרו בדירה. בן הזוג מקבל את כל החלק של מי שנפטר בדירה, ועוד שני שלישים מהשאר.',
    build: make(3_000_000, (i) => {
      i.estate.apartmentValue = 2_400_000;
      i.estate.apartmentPercent = 50;
      i.spouse = { ...i.spouse, status: 'married', threeYearsAndHome: true };
      i.family.fullSiblings = [newPerson('אח/ות 1'), newPerson('אח/ות 2')];
    }),
  },
  {
    id: 'apartmentGrandchildren',
    label: 'בן זוג, נכדים ודירה',
    info: 'הבן כבר לא בחיים, ושני הילדים שלו מקבלים במקומו. יש נכדים, ולכן כלל 3 השנים לא חל: בן הזוג מקבל חצי מהדירה וחצי מהכסף.',
    build: make(900_000, (i) => {
      i.estate.apartmentValue = 600_000;
      i.spouse = { ...i.spouse, status: 'married', threeYearsAndHome: true };
      i.family.children = [newPerson('ילד/ה', false, [newPerson('נכד/ה 1'), newPerson('נכד/ה 2')])];
    }),
  },
  {
    id: 'spouseUncle',
    label: 'בן זוג ודוד',
    info: 'דוד הוא קרוב רחוק מדי כשיש בן זוג. בן הזוג מקבל הכול.',
    build: make(600_000, (i) => {
      i.spouse.status = 'married';
      i.family.maternalUncles = [newPerson('דוד/ה')];
    }),
  },
  {
    id: 'halfSiblings',
    label: 'אח מלא ואח מצד אבא',
    info: 'האח המלא מקבל גם דרך אמא וגם דרך אבא. האח השני מקבל רק דרך אבא. לכן החלוקה היא שלושה רבעים ורבע.',
    build: make(1_000_000, (i) => {
      i.family.fullSiblings = [newPerson('אח/ות משני ההורים')];
      i.family.paternalHalf = [newPerson('אח/ות מצד אבא')];
    }),
  },
  {
    id: 'deadEnd',
    label: 'רק אח מצד אבא',
    info: 'לאמא אין ילדים אחרים, אז הצד שלה הוא "מבוי סתום". החלק שלה עובר לצד של אבא, והאח מקבל הכול.',
    build: make(1_000_000, (i) => {
      i.family.paternalHalf = [newPerson('אח/ות מצד אבא')];
    }),
  },
  {
    id: 'ketubah',
    label: 'כתובה',
    info: 'הכתובה היא 200,000 ₪ מתוך ירושה של מיליון. האישה מקבלת 500,000 ₪ בסך הכול, והכתובה כבר בפנים.',
    build: make(1_000_000, (i) => {
      i.estate.ketubah = 200_000;
      i.spouse.status = 'married';
      i.family.children = [newPerson('ילד/ה 1')];
    }),
  },
];
