import { useState } from 'react';
import { minorNotes } from '../engine/minors';
import type { CalcResult } from '../engine/types';
import { InfoPanel } from './Info';

export function Minors({ result }: { result: CalcResult }) {
  const [picked, setPicked] = useState<string[]>([]);
  const heirs = result.heirs.filter((h) => h.id !== 'spouse' && h.circle !== 'state');
  if (result.errors.length > 0 || heirs.length === 0) return null;
  const notes = minorNotes(result, picked);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <section className="card">
      <InfoPanel title="יש יורש מתחת לגיל 18?">קטין מקבל את אותו סכום כמו מבוגר. מה שמשתנה הוא מי מנהל את הכסף, ואילו פעולות צריכות אישור.</InfoPanel>
      <div className="field-label">מסמנים מי מהיורשים קטין:</div>
      <div className="pills">
        {heirs.map((h) => (
          <label key={h.id} className={picked.includes(h.id) ? 'pill on' : 'pill'}>
            <input type="checkbox" checked={picked.includes(h.id)} onChange={() => toggle(h.id)} />
            {h.name}
          </label>
        ))}
      </div>
      {notes.length > 0 && (
        <ol className="steps minors">
          {notes.map((n) => (
            <li key={n.text}>
              {n.text} {n.law && <span className="law">{n.law}</span>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
