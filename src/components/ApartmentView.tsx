import { pctText, toNumber } from '../engine/fraction';
import type { CalcInput, CalcResult, Heir } from '../engine/types';
import { formatAmount } from '../format';
import { InfoPanel } from './Info';

const W = 640;
const H = 300;

interface Room {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** תוכנית דירה ששטח כל חדר בה יחסי לחלק בבעלות */
export function ApartmentView({ input, result }: { input: CalcInput; result: CalcResult }) {
  const { apartmentValue, apartmentPercent, unit } = input.estate;
  const money = (v: number) => formatAmount(v, unit);
  const active = apartmentValue > 0 && apartmentPercent > 0 && result.errors.length === 0;

  if (!active) return null;

  const owners = result.heirs.filter((h) => toNumber(h.apartmentShare) > 0);
  const inEstate = Math.min(apartmentPercent, 100) / 100;
  const estateW = W * inEstate;

  // בן הזוג מקבל רצועה לכל הגובה. שאר היורשים זה מתחת לזה
  const spouse = owners.find((h) => h.id === 'spouse');
  const others = owners.filter((h) => h !== spouse);
  const spouseW = spouse ? estateW * toNumber(spouse.apartmentShare) : 0;
  const othersTotal = others.reduce((s, h) => s + toNumber(h.apartmentShare), 0);

  const rooms: { heir: Heir; room: Room; tone: number }[] = [];
  if (spouse) rooms.push({ heir: spouse, room: { x: W - spouseW, y: 0, w: spouseW, h: H }, tone: 0 });
  let y = 0;
  others.forEach((heir, i) => {
    const h = (H * toNumber(heir.apartmentShare)) / othersTotal;
    rooms.push({ heir, room: { x: W - estateW, y, w: estateW - spouseW, h }, tone: 1 + (i % 4) });
    y += h;
  });

  const ofWhole = (h: Heir) => Math.round(toNumber(h.apartmentShare) * inEstate * 10000) / 100;

  return (
    <section className="card">
      <InfoPanel title="מי מקבל את הדירה?">
        <p>חדר גדול יותר אומר חלק גדול יותר. זה רק ציור, אף אחד לא בונה קירות.</p>
        <p>
          לפעמים בן הזוג מקבל את כל החלק בדירה: כשאין ילדים ואין הורים, היו זוג 3 שנים או יותר, וגרו בה יחד (סעיף 11(א)(2)). יש ילדים או הורים? הדירה מתחלקת כמו כל השאר.
        </p>
        <p>בן זוג, ילדים והורים שגרו עם מי שנפטר בדירה שלו יכולים להמשיך לגור בה, כשוכרים של מי שירש אותה (סעיף 115).</p>
      </InfoPanel>

      <>
          <svg className="apartment" viewBox={`-10 -10 ${W + 20} ${H + 34}`} role="img" aria-label={`חלוקת הדירה: ${owners.map((h) => `${h.name} ${ofWhole(h)}%`).join(', ')}`}>
            <defs>
              <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="10" height="10" fill="#f7f8fa" />
                <line x1="0" y1="0" x2="0" y2="10" stroke="#a8aeb5" strokeWidth="2" />
              </pattern>
            </defs>
            {inEstate < 1 && (
              <g className="room">
                <rect x={0} y={0} width={W - estateW} height={H} fill="url(#hatch)" />
                {W - estateW > 130 && (
                  <>
                    <rect x={(W - estateW) / 2 - 62} y={H / 2 - 26} width={124} height={48} rx={6} className="label-bg" />
                    <text x={(W - estateW) / 2} y={H / 2 - 6}>לא מחלקים</text>
                    <text x={(W - estateW) / 2} y={H / 2 + 14}>{Math.round((1 - inEstate) * 10000) / 100}%</text>
                  </>
                )}
              </g>
            )}
            {rooms.map(({ heir, room, tone }) => {
              const cx = room.x + room.w / 2;
              const cy = room.y + room.h / 2;
              const fits = room.w > 90 && room.h > 26;
              const tall = room.h > 70;
              return (
                <g key={heir.id} className={`room tone-${tone}`}>
                  <title>{`${heir.name}: ${ofWhole(heir)}% מהדירה, ${money(heir.apartment)}`}</title>
                  <rect x={room.x} y={room.y} width={room.w} height={room.h} />
                  {fits && tall && (
                    <>
                      <text x={cx} y={cy - 14} className="room-name">{heir.name}</text>
                      <text x={cx} y={cy + 8}>{ofWhole(heir)}% מהדירה</text>
                      <text x={cx} y={cy + 28}>{money(heir.apartment)}</text>
                    </>
                  )}
                  {fits && !tall && <text x={cx} y={cy + 5}>{`${heir.name}: ${ofWhole(heir)}%`}</text>}
                </g>
              );
            })}
            {/* קירות חוץ, חלונות ודלת כניסה */}
            <rect x={0} y={0} width={W} height={H} className="walls" />
            {[110, 320, 530].map((wx) => (
              <g key={wx}>
                <line x1={wx - 34} x2={wx + 34} y1={0} y2={0} className="window-gap" />
                <line x1={wx - 34} x2={wx + 34} y1={0} y2={0} className="window" />
              </g>
            ))}
            <line x1={W / 2 - 22} x2={W / 2 + 22} y1={H} y2={H} className="window-gap" />
            <path d={`M ${W / 2 - 22} ${H} v 18 M ${W / 2 - 22} ${H + 18} Q ${W / 2 + 18} ${H + 18} ${W / 2 + 22} ${H}`} className="door" />
          </svg>

          <table className="mini">
            <thead>
              <tr>
                <th>מי</th>
                <th>כמה מהדירה</th>
                <th>שווי</th>
              </tr>
            </thead>
            <tbody>
              {owners.map((h) => (
                <tr key={h.id}>
                  <td>{h.name}</td>
                  <td>{ofWhole(h)}%</td>
                  <td>{money(h.apartment)}</td>
                </tr>
              ))}
              {inEstate < 1 && (
                <tr className="muted">
                  <td>לא היה של מי שנפטר, ולכן לא מחלקים</td>
                  <td>{Math.round((1 - inEstate) * 10000) / 100}%</td>
                  <td>{money(apartmentValue * (1 - inEstate))}</td>
                </tr>
              )}
            </tbody>
          </table>

          <p className="note">
            {explain(result, spouse)}
            {result.ketubah?.exceedsShare && ' הציור מראה את החלקים לפני תשלום הכתובה.'}
          </p>
      </>
    </section>
  );
}

function explain(result: CalcResult, spouse: Heir | undefined): string {
  if (!spouse) return 'אין בן זוג, ולכן הדירה מתחלקת כמו כל שאר הרכוש.';
  const share = pctText(spouse.apartmentShare);
  if (result.circles[1].status !== 'inherits' && result.heirs.length === 1) return 'בן/בת הזוג מקבל/ת הכול, כולל הדירה.';
  if (result.apartmentAllToSpouse) return 'היו נשואים (או זוג בלי חתונה) 3 שנים או יותר, וגרו כאן ביחד ביום הפטירה. לכן כל החלק בדירה עובר לבן/בת הזוג, והאחרים לא מקבלים ממנה.';
  const tierOne = spouse.restShare.n === 1 && spouse.restShare.d === 2;
  if (tierOne) return `יש ילדים או הורים, ולכן אין לדירה כלל מיוחד. בן/בת הזוג מקבל/ת ${share} מהחלק שמחלקים, כמו בשאר הרכוש.`;
  if (result.legalSpouse) return `בני הזוג מהנישואים כבר לא גרו יחד בדירה, ולכן אין כלל מיוחד. מקבלים ${share} מהחלק שמחלקים, כמו בשאר הרכוש.`;
  return `לא סימנתם שהיו זוג 3 שנים וגרו כאן, ולכן בן/בת הזוג מקבל/ת ${share} מהחלק שמחלקים. אם כן היו, כל החלק הזה היה עובר אליו או אליה.`;
}
