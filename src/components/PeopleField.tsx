import type { ReactNode } from 'react';
import { newPerson } from '../data/presets';
import type { Person } from '../engine/types';
import { Field } from './Info';

const MAX_PEOPLE = 15;

interface ListProps {
  people: Person[];
  /** שם ברירת מחדל לאדם חדש, למשל "ילד/ה" */
  noun: string;
  onChange: (people: Person[]) => void;
}

function nextName(people: Person[], noun: string) {
  let n = people.length + 1;
  while (people.some((p) => p.name === `${noun} ${n}`)) n++;
  return `${noun} ${n}`;
}

function PeopleList({ people, noun, onChange }: ListProps) {
  const update = (id: string, patch: Partial<Person>) => onChange(people.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  return (
    <div className="people">
      {people.map((p) => (
        <div key={p.id} className="person">
          <div className="person-row">
            <input type="text" value={p.name} maxLength={30} aria-label="שם" onChange={(e) => update(p.id, { name: e.target.value })} />
            <select value={p.alive ? 'alive' : 'dead'} aria-label={`מצב: ${p.name}`} onChange={(e) => update(p.id, { alive: e.target.value === 'alive' })}>
              <option value="alive">בחיים</option>
              <option value="dead">כבר לא בחיים</option>
            </select>
            <button type="button" className="remove" aria-label={`הסרת ${p.name}`} onClick={() => onChange(people.filter((x) => x.id !== p.id))}>
              הסרה
            </button>
          </div>
          {!p.alive && (
            <div className="descendants">
              <div className="muted">
                {p.children.length > 0 ? `הילדים של ${p.name} מקבלים במקום:` : `היו ל${p.name} ילדים? להוסיף אותם כאן. אם לא, לא צריך למלא כלום.`}
              </div>
              <PeopleList people={p.children} noun="ילד/ה" onChange={(children) => update(p.id, { children })} />
            </div>
          )}
        </div>
      ))}
      {people.length < MAX_PEOPLE && (
        <button type="button" className="add" onClick={() => onChange([...people, newPerson(nextName(people, noun))])}>
          + הוספת {noun}
        </button>
      )}
    </div>
  );
}

export function PeopleField({ label, info, ...list }: ListProps & { label: string; info: ReactNode }) {
  return (
    <Field label={list.people.length > 0 ? `${label} (${list.people.length})` : label} info={info}>
      <PeopleList {...list} />
    </Field>
  );
}
