import { useState } from 'react';
import { fracWord, toNumber } from '../engine/fraction';
import type { CalcInput, CalcResult, Heir } from '../engine/types';
import { formatAmount } from '../format';
import { InfoButton, InfoPanel } from './Info';

const round1 = (v: number) => Math.round(v * 10) / 10;

function HeirRow({ heir, input, result }: { heir: Heir; input: CalcInput; result: CalcResult }) {
  const [open, setOpen] = useState(false);
  const money = (v: number) => formatAmount(v, input.estate.unit);
  const { total, apartment, chattels } = result.amounts;
  const share = total > 0 ? heir.total / total : toNumber(heir.restShare);
  const percent = round1(share * 100);
  // מילה כמו "חצי" מוצגת רק כשהיא נכונה לגבי הסכום כולו
  const word = Math.abs(share - toNumber(heir.restShare)) < 1e-9 ? fracWord(heir.restShare) : null;
  const split = apartment > 0 || chattels > 0;

  return (
    <li className={`heir-row c${heir.circle}`}>
      <div className="heir-top">
        <span className="heir-name">{heir.name}</span>
        <strong className="heir-sum">{money(heir.total)}</strong>
        <InfoButton open={open} onClick={() => setOpen(!open)} label={`למה ${heir.name}?`} />
      </div>
      <div className="heir-share">
        <div className="bar">
          <span style={{ width: `${percent}%` }} />
        </div>
        <span className="heir-pct">{word ?? `${percent}%`}</span>
      </div>
      {open && (
        <div className="info-box">
          <p>{heir.why}</p>
          {split && (
            <p>
              מה יש בסכום: {heir.chattels > 0 && `דברי הבית ${money(heir.chattels)}, `}
              {apartment > 0 && `מהדירה ${money(heir.apartment)}, `}
              {`משאר הרכוש ${money(heir.rest)}.`}
            </p>
          )}
          {result.ketubah?.exceedsShare && heir.id !== 'spouse' && <p>הסכום קטן יותר כי הכתובה שולמה קודם.</p>}
        </div>
      )}
    </li>
  );
}

export function Results({ input, result }: { input: CalcInput; result: CalcResult }) {
  const money = (v: number) => formatAmount(v, input.estate.unit);
  const k = result.ketubah;
  return (
    <section className="card results" aria-live="polite">
      <InfoPanel title="מי מקבל וכמה?">לחיצה על i ליד כל שם מסבירה למה הוא מקבל ומאיפה הסכום.</InfoPanel>

      {result.errors.map((e) => (
        <p key={e} className="note strong">
          {e}
        </p>
      ))}
      {result.errors.length === 0 && (
        <>
          <p className="summary">{result.summary}</p>
          <ul className="heirs">
            {result.heirs.map((h) => (
              <HeirRow key={h.id} heir={h} input={input} result={result} />
            ))}
          </ul>
        </>
      )}

      {k && (
        <p className="note">
          <strong>הכתובה: </strong>
          {k.exceedsShare
            ? `הכתובה (${money(k.requested)}) גדולה מהחלק בירושה (${money(k.inheritance)}). היא חוב, ולכן האישה מקבלת ${money(k.paid)} לפני כולם.${k.exceedsEstate ? ' הרכוש לא מספיק כדי לשלם את כולה.' : ''}`
            : `מתוך ${money(k.inheritance)} שהאישה מקבלת, ${money(k.paid)} הם הכתובה. היא לא מקבלת אותה בנוסף.`}{' '}
          זה נכון כשסכום הכתובה סביר. מה נחשב סביר? זו שאלה לעורך דין.
        </p>
      )}
      {result.warnings.map((w) => (
        <p key={w} className="note strong">
          <strong>כדאי לבדוק: </strong>
          {w}
        </p>
      ))}
    </section>
  );
}

export function StepLog({ result }: { result: CalcResult }) {
  return (
    <section className="card">
      <InfoPanel title="איך הגענו לזה?">כל צעד בחישוב, לפי הסדר. ליד כל צעד מופיע הסעיף בחוק הירושה, למי שרוצה לבדוק.</InfoPanel>
      <ol className="steps">
        {result.steps.map((s, i) => (
          <li key={i}>
            {s.text} {s.law && <span className="law">סעיף {s.law}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
