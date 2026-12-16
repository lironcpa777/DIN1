import { useMemo, useState } from 'react';
import { ApartmentView } from './components/ApartmentView';
import { FamilyTree } from './components/FamilyTree';
import { InfoButton } from './components/Info';
import { InputPanel } from './components/InputPanel';
import { Minors } from './components/Minors';
import { MutualWills } from './components/MutualWills';
import { Results, StepLog } from './components/Results';
import { ThreeYears } from './components/ThreeYears';
import { PRESETS, freshInput } from './data/presets';
import { calculate } from './engine/calculate';

type Tab = 'intestate' | 'mutual';

const WORDS: [string, string][] = [
  ['צוואה', 'מסמך שבו אדם כותב מי יקבל את הרכוש שלו.'],
  ['ירושה על פי דין', 'החלוקה שהחוק קובע כשאין צוואה. זה מה שהמחשבון מחשב.'],
  ['עיזבון', 'כל הרכוש שנשאר אחרי אדם שנפטר, והוא עובר בירושה.'],
  ['מוריש', 'מי שנפטר והשאיר רכוש.'],
  ['יורש', 'מי שמקבל חלק מהרכוש.'],
  ['ענף', 'אדם אחד במשפחה וכל הילדים שלו. בשפה המשפטית: גזע.'],
  ['מעגל', 'קבוצת קרובים: ילדים, הורים או סבים. בשפה המשפטית: פרנטלה.'],
  ['ידועים בציבור', 'בני זוג שחיים יחד כמו משפחה, בלי חתונה.'],
];

export function App() {
  const [tab, setTab] = useState<Tab>('intestate');
  const [input, setInput] = useState(() => PRESETS[0]!.build());
  const [presetId, setPresetId] = useState<string | null>(PRESETS[0]!.id);
  const [session, setSession] = useState(0);
  const result = useMemo(() => calculate(input), [input]);
  const preset = PRESETS.find((p) => p.id === presetId);
  const [infoOpen, setInfoOpen] = useState(true);

  const load = (next: typeof input, id: string | null) => {
    setInput(next);
    setPresetId(id);
    setInfoOpen(true);
    setSession((s) => s + 1);
  };

  return (
    <div className="container">
      <header>
        <h1>מעגלי הורשה: מי יורש כשאין צוואה?</h1>
        <p>עונים על חמש שאלות קצרות, ורואים מי מקבל, כמה ולמה. בלי מילים מסובכות.</p>
      </header>

      <nav className="tabs" role="tablist">
        {(
          [
            ['intestate', 'אין צוואה'],
            ['mutual', 'יש צוואה משותפת לבני זוג'],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>

      <div hidden={tab !== 'intestate'}>
        <section className="card intro">
          <h2>הרעיון בקצרה</h2>
          <ol className="idea">
            <li>
              <b>בן הזוג מקבל ראשון.</b> כמה? תלוי מי עוד נשאר.
            </li>
            <li>
              <b>המעגל הקרוב ביותר מקבל את השאר.</b> קודם ילדים, אחר כך הורים ואחים, ובסוף סבים ודודים.
            </li>
            <li>
              <b>מי שכבר לא בחיים? הילדים שלו מקבלים במקומו.</b> הם מתחלקים בחלק שלו.
            </li>
          </ol>
        </section>

        <section className="card presets">
          <div className="field-label">לא בטוחים איך מתחילים? אפשר לבחור דוגמה ולשנות אותה</div>
          <div className="chips">
            {PRESETS.map((p) => (
              <button key={p.id} type="button" className={p.id === presetId ? 'chip on' : 'chip'} aria-pressed={p.id === presetId} onClick={() => load(p.build(), p.id)}>
                {p.label}
              </button>
            ))}
            <button type="button" className="reset" onClick={() => load(freshInput(), null)}>
              להתחיל מאפס
            </button>
            {preset && <InfoButton open={infoOpen} onClick={() => setInfoOpen(!infoOpen)} label={preset.label} />}
          </div>
          {preset && infoOpen && (
            <div className="info-box">
              <strong>{preset.label}: </strong>
              {preset.info}
            </div>
          )}
        </section>

        <div className="grid">
          <InputPanel
            key={session}
            input={input}
            onChange={(next) => {
              setInput(next);
              setPresetId(null);
            }}
          />
          <div className="sticky">
            <Results input={input} result={result} />
            <ApartmentView input={input} result={result} />
            <ThreeYears input={input} result={result} />
            <Minors key={session} result={result} />
            <StepLog result={result} />
          </div>
        </div>

        <FamilyTree input={input} result={result} />

        <section className="card">
          <details>
            <summary>מילון קטן: מה אומרות המילים של עורכי הדין?</summary>
            <dl className="words">
              {WORDS.map(([word, meaning]) => (
                <div key={word}>
                  <dt>{word}</dt>
                  <dd>{meaning}</dd>
                </div>
              ))}
            </dl>
          </details>
        </section>
      </div>

      <div hidden={tab !== 'mutual'}>
        <MutualWills />
      </div>

      <footer>
        <p>
          <strong>חשוב לדעת: </strong>
          המחשבון עוזר להבין את הכללים של חוק הירושה, התשכ"ה-1965. הוא לא ייעוץ משפטי. לפני שמחליטים משהו, כדאי לדבר עם עורך דין.
        </p>
        <p>הוא לא מחשב מיסים, מזונות, יורש שוויתר על חלקו או מי שאסור לו לרשת. מה שמקלידים כאן נשאר אצלכם בדפדפן ולא נשלח לשום מקום.</p>
      </footer>
    </div>
  );
}
