import type { CalcResult, Step } from './types';

/** מה משתנה כשחלק מהיורשים קטינים (מתחת לגיל 18). הסכומים לא משתנים */
export function minorNotes(result: CalcResult, minorIds: string[]): Step[] {
  const minors = result.heirs.filter((h) => minorIds.includes(h.id) && h.id !== 'spouse' && h.circle !== 'state');
  if (minors.length === 0) return [];
  const names = minors.map((h) => h.name).join(', ');
  const one = minors.length === 1;
  const notes: Step[] = [
    { text: `${names} ${one ? 'מקבל' : 'מקבלים'} בדיוק אותו סכום. הגיל לא משנה את החלוקה.`, law: 'חוק הירושה, סעיפים 10–14' },
    { text: 'הכסף לא נמסר לילד עצמו. ההורים שלו מנהלים ושומרים אותו בשבילו, עד גיל 18.', law: 'חוק הכשרות, סעיפים 14–15' },
  ];
  if (minors.some((h) => h.apartment > 0)) {
    notes.push({ text: 'רוצים למכור את החלק של הילד בדירה? צריך אישור מראש. מבקשים מהאפוטרופוס הכללי, ואם הוא לא מאשר, מבית המשפט.', law: 'חוק הכשרות, סעיפים 20(1), 74א' });
  }
  if (result.hasSpouse) {
    notes.push({ text: 'אם בן הזוג הוא גם ההורה של הילד: עסקה ביניהם, למשל שההורה לוקח את החלק של הילד, צריכה אישור מראש.', law: 'חוק הכשרות, סעיף 20(5)' });
  }
  notes.push({ text: 'ויתור על החלק בירושה? קטין יכול לוותר רק באישור בית המשפט.', law: 'חוק הירושה, סעיף 6(ג)' });
  return notes;
}
