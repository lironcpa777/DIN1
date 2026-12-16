import { useState, type ReactNode } from 'react';
import { GRANDPARENT_KEYS, GRANDPARENT_NAMES, hasLine, isLegalSpouse, spouseInherits } from '../engine/calculate';
import type { CalcInput, Estate, Family, Spouse } from '../engine/types';
import { formatAmount } from '../format';
import { Choice, InfoPanel, NumberField } from './Info';
import { PeopleField } from './PeopleField';

const LIFE: ['alive' | 'dead', string][] = [
  ['alive', 'בחיים'],
  ['dead', 'לא בחיים'],
];
const YES_NO: ['yes' | 'no', string][] = [
  ['yes', 'כן'],
  ['no', 'לא'],
];

/** שאלה ממוספרת. כשהתשובה לא תשנה את התוצאה, היא מתקפלת */
function Question({ n, title, info, skip, children }: { n: number; title: string; info: ReactNode; skip?: string | null; children: ReactNode }) {
  return (
    <section className="card question">
      <InfoPanel title={title} number={n}>
        {info}
      </InfoPanel>
      {skip ? (
        <details>
          <summary>{skip} אפשר לדלג.</summary>
          {children}
        </details>
      ) : (
        children
      )}
    </section>
  );
}

export function InputPanel({ input, onChange }: { input: CalcInput; onChange: (input: CalcInput) => void }) {
  const { estate, spouse, family } = input;
  const setEstate = (p: Partial<Estate>) => onChange({ ...input, estate: { ...estate, ...p } });
  const setSpouse = (p: Partial<Spouse>) => onChange({ ...input, spouse: { ...spouse, ...p } });
  const setFamily = (p: Partial<Family>) => onChange({ ...input, family: { ...family, ...p } });

  // נקבע פעם אחת בטעינת הדוגמה, כדי ששדה לא ייעלם באמצע ההקלדה
  const [hasApartment, setHasApartment] = useState(estate.apartmentValue > 0);
  const [moreOpen] = useState(estate.ketubah > 0 || estate.chattels > 0);
  const [halfOpen] = useState(family.maternalHalf.length + family.paternalHalf.length > 0);

  // בן זוג שחי עם המוריש וגם יורש אותו
  const hasSpouse = spouseInherits(spouse) && !isLegalSpouse(spouse);
  const suffix = estate.unit === 'ils' ? '₪' : 'פרוסות';
  const hasChildren = family.children.some(hasLine);
  const parentAlive = family.motherAlive || family.fatherAlive;
  const hasCloseFamily = parentAlive || [...family.fullSiblings, ...family.maternalHalf, ...family.paternalHalf].some(hasLine);
  const apartmentRuleMatters = hasSpouse && hasApartment && !hasChildren && !parentAlive;

  return (
    <div>
      <Question
        n={1}
        title="יש בן או בת זוג?"
        info={
          <>
            <p>בן הזוג מקבל ראשון. כמה? תלוי מי עוד נשאר במשפחה:</p>
            <ul>
              <li>יש ילדים או הורים: חצי.</li>
              <li>יש רק אחים או סבים: שני שלישים.</li>
              <li>יש רק דודים, או אף אחד: הכול.</li>
            </ul>
          </>
        }
      >
        <Choice
          label="מה היה המצב ביום הפטירה?"
          info='מי שחיו יחד כמו משפחה, באותו משק בית ובלי חתונה, נקראים "ידועים בציבור". בדרך כלל הם מקבלים כמו זוג נשוי (סעיף 55). לגור יחד לא תמיד מספיק: בית המשפט בודק אם הסכימו, במילים או במעשים, להיות כמו נשואים. זוג שרק מנסה לגור יחד, או מאורס ומחכה לחתונה, אולי לא ייחשב.'
          value={spouse.status}
          onChange={(status) => setSpouse({ status })}
          options={[
            ['none', 'אין בן זוג'],
            ['married', 'היו נשואים'],
            ['commonLaw', 'חיו יחד בלי חתונה'],
          ]}
        />
        {spouse.status === 'commonLaw' && (
          <Choice
            label="אחד מהם עוד היה נשוי למישהו אחר?"
            info="מי שנפרד ולא התגרש עדיין נשוי. אם כן, מי שחי עם הנפטר בלי חתונה לא יורש בלי צוואה (סעיף 55). אם הנפטר הוא שהיה נשוי, יורש מי שנשוי לו רשמית (סעיף 11)."
            value={spouse.otherMarriage}
            onChange={(otherMarriage) => setSpouse({ otherMarriage })}
            options={[
              ['none', 'לא'],
              ['deceased', 'כן, מי שנפטר'],
              ['survivor', 'כן, מי שנשאר בחיים'],
            ]}
          />
        )}
        {spouse.status === 'commonLaw' && spouse.otherMarriage === 'none' && (
          <Choice
            label="חתמו על הסכם שלא יירשו זה את זה?"
            info="הסכם הוא לא צוואה. השופטים חלוקים אם הוא מספיק כדי לבטל את הירושה של זוג שחי יחד בלי חתונה."
            value={spouse.noInheritAgreement ? 'yes' : 'no'}
            onChange={(v) => setSpouse({ noInheritAgreement: v === 'yes' })}
            options={YES_NO}
          />
        )}
      </Question>

      <Question
        n={2}
        title="היו ילדים?"
        info="הילדים הם המעגל הקרוב ביותר, והם מתחלקים שווה בשווה. אם יש ילדים או נכדים, הורים ואחים לא מקבלים דבר (סעיפים 12-13)."
      >
        <PeopleField
          label="ילדים"
          noun="ילד/ה"
          people={family.children}
          onChange={(children) => setFamily({ children })}
          info="להוסיף גם ילד שכבר לא בחיים, ואז את הילדים שלו. הם יקבלו את החלק שלו. ילד מאומץ יורש כמו כל ילד (סעיף 16). גם תינוק שנולד עד 300 יום אחרי הפטירה נחשב (סעיף 3)."
        />
      </Question>

      <Question
        n={3}
        title="הורים ואחים"
        skip={hasChildren ? 'יש ילדים או נכדים, ולכן הורים ואחים לא יורשים.' : null}
        info={
          <>
            <p>אם אין ילדים, הרכוש עולה להורים: חצי לאמא וחצי לאבא. הורה שכבר לא בחיים? הילדים שלו מקבלים במקומו, כלומר האחים.</p>
            <p>יש כלל מיוחד: אם יש גם בן זוג וגם הורה בחיים, האחים לא מקבלים (סעיף 14(א)).</p>
          </>
        }
      >
        <div className="row-2">
          <Choice label="אמא" info="אם אמא בחיים, היא מקבלת את החלק שלה בעצמה." value={family.motherAlive ? 'alive' : 'dead'} onChange={(v) => setFamily({ motherAlive: v === 'alive' })} options={LIFE} />
          <Choice label="אבא" info="אם אבא בחיים, הוא מקבל את החלק שלו בעצמו." value={family.fatherAlive ? 'alive' : 'dead'} onChange={(v) => setFamily({ fatherAlive: v === 'alive' })} options={LIFE} />
        </div>
        <PeopleField
          label="אחים ואחיות משני ההורים"
          noun="אח/ות"
          people={family.fullSiblings}
          onChange={(fullSiblings) => setFamily({ fullSiblings })}
          info="אח שכבר לא בחיים? להוסיף אותו ואז את הילדים שלו. הם יקבלו במקומו."
        />
        <details open={halfOpen}>
          <summary>יש אחים רק מצד אמא או רק מצד אבא?</summary>
          <PeopleField label="אחים רק מצד אמא" noun="אח/ות מצד אמא" people={family.maternalHalf} onChange={(maternalHalf) => setFamily({ maternalHalf })} info="הם מקבלים רק דרך אמא." />
          <PeopleField label="אחים רק מצד אבא" noun="אח/ות מצד אבא" people={family.paternalHalf} onChange={(paternalHalf) => setFamily({ paternalHalf })} info="הם מקבלים רק דרך אבא." />
        </details>
      </Question>

      <Question
        n={4}
        title="סבים, סבתות ודודים"
        skip={hasChildren ? 'יש ילדים או נכדים, ולכן סבים ודודים לא יורשים.' : hasCloseFamily ? 'יש הורים, אחים או אחיינים, והם קרובים יותר.' : null}
        info="מגיעים לכאן רק אם אין ילדים, נכדים, הורים, אחים או אחיינים. סבא או סבתא שכבר לא בחיים? הדודים מקבלים במקומם. אבל אם יש בן זוג, דודים לא מקבלים."
      >
        <div className="row-2">
          {GRANDPARENT_KEYS.map((key) => (
            <Choice
              key={key}
              label={GRANDPARENT_NAMES[key]}
              info="מי שבחיים מקבל חלק שווה לשאר הענפים במעגל הזה."
              value={family.grandparentsAlive[key] ? 'alive' : 'dead'}
              onChange={(v) => setFamily({ grandparentsAlive: { ...family.grandparentsAlive, [key]: v === 'alive' } })}
              options={LIFE}
            />
          ))}
        </div>
        <PeopleField label="דודים מצד אמא" noun="דוד/ה מצד אמא" people={family.maternalUncles} onChange={(maternalUncles) => setFamily({ maternalUncles })} info="בן דוד? להוסיף את הדוד כמי שלא בחיים, ואז את הילדים שלו." />
        <PeopleField label="דודים מצד אבא" noun="דוד/ה מצד אבא" people={family.paternalUncles} onChange={(paternalUncles) => setFamily({ paternalUncles })} info="בן דוד? להוסיף את הדוד כמי שלא בחיים, ואז את הילדים שלו." />
        <details>
          <summary>יש דודים שהם ילדים רק של סבא או רק של סבתא?</summary>
          {GRANDPARENT_KEYS.map((key) => (
            <PeopleField
              key={key}
              label={`ילדים רק של ${GRANDPARENT_NAMES[key]}`}
              noun="דוד/ה"
              people={family.halfUncles[key]}
              onChange={(people) => setFamily({ halfUncles: { ...family.halfUncles, [key]: people } })}
              info="הם מקבלים רק במקום הסבא או הסבתא האלה."
            />
          ))}
        </details>
      </Question>

      <Question
        n={5}
        title="כמה רכוש יש לחלק?"
        info={
          <>
            <p>סופרים רק מה שהיה שייך למי שנפטר, אחרי שמחזירים את החובות. החלק של בן הזוג ברכוש המשותף לא נכנס.</p>
            <p>יש כסף שבדרך כלל לא נכנס לכאן, כי הוא הולך ישר למי שנרשם לקבל אותו: ביטוח חיים, קופת גמל וקרן השתלמות (סעיף 147).</p>
          </>
        }
      >
        <NumberField label="שווי כל הרכוש" info="הכול ביחד: כסף, החלק בדירה, רכב וכל השאר. לא יודעים בדיוק? אפשר להתחיל בהערכה." value={estate.total} onChange={(total) => setEstate({ total })} suffix={suffix} />
        <Choice
          label="יש דירה בתוך הרכוש הזה?"
          info="לפעמים יש לדירה כלל מיוחד, ולכן שואלים עליה בנפרד."
          value={hasApartment ? 'yes' : 'no'}
          onChange={(v) => {
            setHasApartment(v === 'yes');
            if (v === 'no') setEstate({ apartmentValue: 0 });
          }}
          options={YES_NO}
        />
        {hasApartment && (
          <>
            <div className="row-2">
              <NumberField label="כמה שווה כל הדירה?" info="השווי של הדירה כולה, גם אם רק חלק ממנה היה שייך למי שנפטר." value={estate.apartmentValue} onChange={(apartmentValue) => setEstate({ apartmentValue })} suffix={suffix} />
              <NumberField label="כמה ממנה היה של מי שנפטר?" info="רשומה חצי-חצי על שני בני הזוג? 50. כולה של מי שנפטר? 100." value={estate.apartmentPercent} onChange={(apartmentPercent) => setEstate({ apartmentPercent })} max={100} suffix="%" />
            </div>
            {estate.apartmentValue > 0 && <p className="muted">מתוך הדירה מחלקים {formatAmount((estate.apartmentValue * estate.apartmentPercent) / 100, estate.unit)}.</p>}
          </>
        )}
        {apartmentRuleMatters && (
          <Choice
            label="היו נשואים 3 שנים או יותר, וביום הפטירה גרו יחד בדירה הזאת?"
            info="שלוש השנים הן של הנישואים, לא של הדירה. גם אם עברו לדירה רק לפני חצי שנה, אפשר לענות כן. זוג בלי חתונה? סופרים את השנים שחיו כמו נשואים. אם כן, ואין ילדים או הורים, בן הזוג מקבל את כל החלק בדירה ולא רק שני שלישים (סעיף 11(א)(2))."
            value={spouse.threeYearsAndHome ? 'yes' : 'no'}
            onChange={(v) => setSpouse({ threeYearsAndHome: v === 'yes' })}
            options={YES_NO}
          />
        )}
        <details open={moreOpen}>
          <summary>עוד פרטים, לא חובה</summary>
          {hasSpouse && (
            <NumberField
              label="דברי הבית והרכב המשפחתי"
              info="ספה, מקרר, רכב משפחתי. הם הולכים קודם לבן הזוג, ורק אחר כך מחלקים את השאר. אוסף אמנות יקר בדרך כלל לא נכלל (סעיף 11(א))."
              value={estate.chattels}
              onChange={(chattels) => setEstate({ chattels })}
              suffix={suffix}
            />
          )}
          {(spouse.status === 'married' || isLegalSpouse(spouse)) && (
            <NumberField
              label="כתובה"
              info="סכום שהבעל התחייב לתת לאישה. היא לא מקבלת גם כתובה וגם ירושה מלאה: הכתובה נספרת בתוך החלק שלה (סעיף 11(ג)). אם הכתובה גדולה יותר, היא חוב שמשלמים קודם, כל עוד הסכום סביר (סעיף 104)."
              value={estate.ketubah}
              onChange={(ketubah) => setEstate({ ketubah })}
              suffix={suffix}
            />
          )}
          <Choice
            label="איך להציג את הסכומים?"
            info="אפשר לחשוב על הירושה כעוגה, ולהקליד 100 פרוסות במקום שקלים."
            value={estate.unit}
            onChange={(unit) => setEstate({ unit })}
            options={[
              ['ils', 'בשקלים'],
              ['coins', 'בפרוסות עוגה'],
            ]}
          />
        </details>
      </Question>
    </div>
  );
}
