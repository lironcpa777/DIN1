import { useLayoutEffect, useMemo, useRef } from 'react';
import { pctText, toNumber } from '../engine/fraction';
import type { CalcInput, CalcResult } from '../engine/types';
import { InfoPanel } from './Info';
import { NODE_H, NODE_W, layoutTree, type TreeNode } from './treeLayout';

const CIRCLES = [
  { n: 1 as const, title: 'מעגל 1', who: 'ילדים ונכדים' },
  { n: 2 as const, title: 'מעגל 2', who: 'הורים, אחים ואחיינים' },
  { n: 3 as const, title: 'מעגל 3', who: 'סבים, דודים ובני דודים' },
];

const STATUS_TEXT = { inherits: 'מקבלים', excluded: 'לא מקבלים', empty: 'אין אף אחד' };

export function FamilyTree({ input, result }: { input: CalcInput; result: CalcResult }) {
  const tree = useMemo(() => layoutTree(input), [input]);
  const heirs = new Map(result.heirs.map((h) => [h.id, h]));
  const scrollRef = useRef<HTMLDivElement>(null);
  const deceasedRef = useRef<SVGGElement>(null);

  // כשהעץ רחב מהמסך, המוריש נשאר במרכז
  useLayoutEffect(() => {
    const box = scrollRef.current?.getBoundingClientRect();
    const self = deceasedRef.current?.getBoundingClientRect();
    if (box && self) scrollRef.current!.scrollLeft += self.x + self.width / 2 - (box.x + box.width / 2);
  }, [tree.width]);

  const flows = (parents: string[], child: string | null) => child !== null && parents.some((p) => result.flowEdges.has(`${p}>${child}`));

  const describe = (n: TreeNode): { text: string; kind: string } => {
    if (n.circle === 'deceased') return { text: '', kind: 'deceased' };
    const heir = heirs.get(n.id);
    if (heir && toNumber(heir.restShare) > 0) return { text: pctText(heir.restShare), kind: `heir c${n.circle}` };
    const passing = result.flow.get(n.id);
    if (passing) return { text: `לא בחיים. ${pctText(passing)} עוברים לילדים`, kind: 'passing' };
    return { text: n.alive ? 'לא מקבל/ת' : 'לא בחיים', kind: n.alive ? 'alive' : 'dead' };
  };

  // קווים שהירושה עברה בהם מצוירים אחרונים, כדי שלא יוסתרו
  const edges = [...tree.edges].sort((a, b) => Number(flows(a.parents, a.child)) - Number(flows(b.parents, b.child)));
  const summary = result.heirs.map((h) => `${h.name} ${pctText(h.restShare)}`).join(', ');

  return (
    <section className="card">
      <InfoPanel title="עץ המשפחה: לאן הולכת הירושה?">
        הסבים למעלה, ההורים מתחתם והילדים למטה. מי שבכחול כהה מקבל. קו זהב מראה איפה הירושה עברה ממי שכבר לא בחיים אל הילדים שלו. האחוזים הם בלי דברי הבית, ובלי דירה שעברה כולה לבן הזוג.
      </InfoPanel>

      <div className="circles">
        {CIRCLES.map(({ n, title, who }) => {
          const c = result.circles[n];
          return (
            <div key={n} className={`circle circle-${n} ${c.status}`}>
              <div className="circle-head">
                <strong>{title}</strong>
                <span className="tag">{STATUS_TEXT[c.status]}</span>
              </div>
              <div>{who}</div>
              <div className="muted">{c.reason}</div>
            </div>
          );
        })}
      </div>

      <div className="tree-scroll" tabIndex={0} ref={scrollRef}>
        <svg
          className="tree"
          viewBox={`0 0 ${tree.width} ${tree.height}`}
          style={{ maxWidth: tree.width * 1.15, minWidth: tree.width * 0.9 }}
          role="img"
          aria-label={`עץ משפחה. מי מקבל: ${summary}`}
        >
          {edges.map((e, i) => (
            <polyline key={i} points={e.points.map((p) => p.join(',')).join(' ')} className={flows(e.parents, e.child) ? 'edge flow' : 'edge'} />
          ))}
          {tree.nodes.map((n) => {
            const { text, kind } = describe(n);
            return (
              <g key={n.id} ref={n.id === 'deceased' ? deceasedRef : undefined} transform={`translate(${n.x - NODE_W / 2} ${n.y})`} className={`node ${kind}`}>
                <title>{text ? `${n.name}: ${text}` : n.name}</title>
                <rect width={NODE_W} height={NODE_H} rx={8} />
                <text x={NODE_W / 2} y={text ? 21 : 30} className="node-name">
                  {n.name.length > 16 ? `${n.name.slice(0, 15)}…` : n.name}
                </text>
                {text && (
                  <text x={NODE_W / 2} y={39} className="node-sub">
                    {kind === 'passing' ? `${pctText(result.flow.get(n.id)!)} לילדים` : text}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="legend">
        <span><i className="sw heir-sw" /> מקבל/ת</span>
        <span><i className="sw pass-sw" /> לא בחיים, הילדים מקבלים במקום</span>
        <span><i className="sw alive-sw" /> בחיים, לא מקבל/ת</span>
        <span><i className="sw dead-sw" /> לא בחיים</span>
      </div>
      {result.hasSpouse && (result.amounts.chattels > 0 || (result.apartmentAllToSpouse && result.amounts.apartment > 0)) && (
        <p className="note">האחוזים בעץ הם אחרי שבן או בת הזוג כבר קיבלו את הדירה או את דברי הבית. הסכום המלא של כל אחד מופיע למעלה, ב"מי מקבל וכמה?".</p>
      )}
      {result.heirs[0]?.circle === 'state' && <p className="note">אין אף אחד בשלושת המעגלים, ולכן הרכוש עובר למדינה.</p>}
    </section>
  );
}
