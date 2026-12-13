import { useId, useState, type ReactNode } from 'react';

export function InfoButton({ open, onClick, label, controls }: { open: boolean; onClick: () => void; label: string; controls?: string }) {
  return (
    <button type="button" className="info-btn" aria-expanded={open} aria-controls={controls} aria-label={`הסבר: ${label}`} title={`הסבר: ${label}`} onClick={onClick}>
      i
    </button>
  );
}

/** כותרת כרטיס עם כפתור מידע */
export function InfoPanel({ title, number, children }: { title: string; number?: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <div className="card-head">
        <h2>
          {number && <span className="q-num">{number}</span>}
          {title}
        </h2>
        <InfoButton open={open} onClick={() => setOpen(!open)} label={title} controls={id} />
      </div>
      {open && (
        <div id={id} className="info-box">
          {children}
        </div>
      )}
    </>
  );
}

/** שדה עם תווית, כפתור מידע ותיבת הסבר */
export function Field({ label, info, htmlFor, children }: { label: string; info: ReactNode; htmlFor?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="field">
      <div className="field-label">
        {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span>{label}</span>}
        <InfoButton open={open} onClick={() => setOpen(!open)} label={label} controls={id} />
      </div>
      {open && (
        <div id={id} className="info-box">
          {info}
        </div>
      )}
      {children}
    </div>
  );
}

export function NumberField({
  label,
  info,
  value,
  onChange,
  max,
  suffix,
}: {
  label: string;
  info: ReactNode;
  value: number;
  onChange: (v: number) => void;
  max?: number;
  suffix?: string;
}) {
  const id = useId();
  // טקסט מקומי, כדי שאפשר יהיה למחוק את השדה ולהקליד מחדש
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Field label={label} info={info} htmlFor={id}>
      <div className="num">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          dir="ltr"
          value={draft ?? value.toLocaleString('he-IL', { maximumFractionDigits: 2 })}
          onFocus={(e) => {
            setDraft(value ? String(value) : '');
            const el = e.currentTarget;
            requestAnimationFrame(() => el.select());
          }}
          onBlur={() => setDraft(null)}
          onChange={(e) => {
            const raw = e.target.value.replace(/[^\d.]/g, '');
            setDraft(raw);
            const n = Number.parseFloat(raw);
            onChange(Math.min(max ?? 1e12, Number.isFinite(n) ? n : 0));
          }}
        />
        {suffix && <span className="suffix">{suffix}</span>}
      </div>
    </Field>
  );
}

export function Choice<T extends string>({
  label,
  info,
  value,
  options,
  onChange,
}: {
  label: string;
  info: ReactNode;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  const name = useId();
  return (
    <Field label={label} info={info}>
      <div className="pills" role="radiogroup" aria-label={label}>
        {options.map(([v, text]) => (
          <label key={v} className={v === value ? 'pill on' : 'pill'}>
            <input type="radio" name={name} checked={v === value} onChange={() => onChange(v)} />
            {text}
          </label>
        ))}
      </div>
    </Field>
  );
}
