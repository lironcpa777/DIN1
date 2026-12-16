import { threeYearRule } from '../engine/threeYears';
import type { CalcInput, CalcResult } from '../engine/types';
import { formatAmount } from '../format';
import { InfoPanel } from './Info';

const TEXT = {
  applies: ['כן, הכלל חל', 'אין ילדים, נכדים או הורים, היו זוג 3 שנים או יותר וגרו יחד בדירה. לכן כל החלק בדירה הולך לבן/בת הזוג. בשאר הרכוש מתחלקים כרגיל.'],
  years: ['לא, הכלל לא חל', 'סימנתם שלא היו נשואים 3 שנים, או שלא גרו יחד בדירה. לכן גם הדירה מתחלקת: שני שלישים לבן/בת הזוג, ושליש לקרובים.'],
  close: ['לא, הכלל לא חל', 'יש ילדים, נכדים או הורים. הם קרובים מאוד, ולכן החוק לא נותן לבן/בת הזוג את כל הדירה. מקבלים חצי מהכול, גם אם היו נשואים 50 שנה.'],
  alone: ['לא צריך את הכלל', 'אין קרובים שצריך להתחלק איתם. בן/בת הזוג מקבל/ת הכול, גם את הדירה.'],
} as const;

/** הכלל המיוחד לדירה: האם הוא חל, ומה ההבדל בשקלים */
export function ThreeYears({ input, result }: { input: CalcInput; result: CalcResult }) {
  const rule = threeYearRule(input, result);
  if (!rule) return null;
  const [answer, why] = TEXT[rule.status];
  const money = (v: number) => formatAmount(v, input.estate.unit);
  // כתובה שגדולה מהחלק בירושה משנה את הסכומים, ואז הטבלאות לא יסתכמו
  const compare =
    rule.withRule && rule.withoutRule && !rule.withRule.ketubah?.exceedsShare && !rule.withoutRule.ketubah?.exceedsShare
      ? ([
          ['אם הכלל חל', rule.withRule, rule.status === 'applies'],
          ['אם הכלל לא חל', rule.withoutRule, rule.status === 'years'],
        ] as const)
      : [];

  return (
    <section className="card">
      <InfoPanel title="כלל 3 השנים: חל כאן?">
        <p>הכלל נותן לבן/בת הזוג את כל החלק של מי שנפטר בדירה. צריך שכל אלה יתקיימו (סעיף 11(א)(2)):</p>
        <ul>
          <li>אין ילדים, נכדים או הורים בחיים.</li>
          <li>היו נשואים 3 שנים או יותר. סופרים את שנות הנישואים, לא את השנים בדירה.</li>
          <li>ביום הפטירה גרו יחד בדירה הזאת.</li>
        </ul>
        <p>הכלל הוא רק על הדירה. כסף, חסכונות וכל השאר מתחלקים כרגיל.</p>
      </InfoPanel>
      <p>
        <strong>{answer}. </strong>
        {why}
      </p>
      {compare.map(([title, r, current]) => (
        <div key={title} className={current ? 'rule-case on' : 'rule-case'}>
          <strong>
            {title}
            {current && ' (המצב שלכם)'}
          </strong>
          <table className="mini">
            <thead>
              <tr>
                <th>מי</th>
                <th>מהדירה</th>
                <th>מהשאר</th>
                <th>ביחד</th>
              </tr>
            </thead>
            <tbody>
              {r.heirs.map((h) => (
                <tr key={h.id}>
                  <td>{h.name}</td>
                  <td>{money(h.apartment)}</td>
                  <td>{money(h.rest + h.chattels)}</td>
                  <td>{money(h.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </section>
  );
}
