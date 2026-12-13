import { useState } from 'react';
import { POST_2005, POST_2005_INFO, PRE_2005, PRE_2005_INFO, type Finding, type Scenario } from '../data/mutualWills';
import { Choice, InfoButton, InfoPanel } from './Info';

type Era = 'pre' | 'post';

function FindingCard({ finding }: { finding: Finding }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="finding">
      <div className="finding-head">
        <strong>{finding.title}</strong>
        <span className="tag">{finding.badge}</span>
        <InfoButton open={open} onClick={() => setOpen(!open)} label={`לפי מה? ${finding.title}`} />
      </div>
      <p>{finding.text}</p>
      {open && (
        <div className="info-box">
          <strong>למי שרוצה לדייק: </strong>
          {finding.info}
        </div>
      )}
    </div>
  );
}

function ScenarioOption({ scenario, name, checked, onSelect }: { scenario: Scenario; name: string; checked: boolean; onSelect: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={checked ? 'scenario on' : 'scenario'}>
      <div className="scenario-row">
        <label>
          <input type="radio" name={name} checked={checked} onChange={onSelect} />
          {scenario.label}
        </label>
        <InfoButton open={open} onClick={() => setOpen(!open)} label={scenario.label} />
      </div>
      {open && <div className="info-box">{scenario.info}</div>}
    </div>
  );
}

export function MutualWills() {
  const [era, setEra] = useState<Era>('post');
  const [selected, setSelected] = useState<Record<Era, string>>({ pre: 'forbid', post: 'isMutual' });
  const scenarios = era === 'pre' ? PRE_2005 : POST_2005;
  const current = scenarios.find((s) => s.id === selected[era])!;

  return (
    <>
      <section className="card intro">
        <h2>"הכול לך, ואחרי שנינו לילדים"</h2>
        <p>
          הרבה זוגות כותבים צוואה ביחד. כל אחד סומך על הצוואה של השני. אבל מה קורה אם אחד מתחרט? או אם אחד נפטר, והשני רוצה לשנות? בחוק קוראים לזה "צוואות הדדיות". בוחרים את המצב שלכם ורואים את התשובה.
        </p>
      </section>
      <div className="grid">
        <section className="card question">
          <InfoPanel title="מתי כתבתם את הצוואה?" number={1}>
            ב-2005 החוק השתנה, ולכן השנה חשובה. נכתבה ב-2005 עצמה? צריך לבדוק את התאריך המדויק.
          </InfoPanel>
          <Choice
            label="שנת הכתיבה"
            info="מסתכלים על היום שבו הצוואה נכתבה, ולא על יום הפטירה."
            value={era}
            onChange={setEra}
            options={[
              ['post', 'ב-2005 או אחרי'],
              ['pre', 'לפני 2005'],
            ]}
          />
          <InfoPanel title={era === 'pre' ? 'מה כתוב בה על שינויים אחרי שאחד נפטר?' : 'מה המצב שלכם?'} number={2}>
            בוחרים את האפשרות שהכי מתאימה. כפתור i מסביר כל אפשרות.
          </InfoPanel>
          {scenarios.map((s) => (
            <ScenarioOption key={s.id} scenario={s} name={`scenario-${era}`} checked={s.id === current.id} onSelect={() => setSelected({ ...selected, [era]: s.id })} />
          ))}
        </section>

        <section className="card results" aria-live="polite">
          <InfoPanel title={current.label}>{era === 'pre' ? PRE_2005_INFO : POST_2005_INFO}</InfoPanel>
          {current.findings.map((f) => (
            <FindingCard key={`${current.id}-${f.title}`} finding={f} />
          ))}
          <p className="note">ההסברים על פסקי הדין מבוססים על חומר לימוד ולא על קריאה של פסקי הדין עצמם. לפני שמחליטים, כדאי לשאול עורך דין.</p>
        </section>
      </div>
    </>
  );
}
