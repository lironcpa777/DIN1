import { GRANDPARENT_KEYS, GRANDPARENT_NAMES, isLegalSpouse } from '../engine/calculate';
import type { CalcInput, GrandparentKey, HeirCircle, Person } from '../engine/types';

export const NODE_W = 112;
export const NODE_H = 50;
const GAP = 16;
const ROW_H = 106;
const TOP = 12;

export interface TreeNode {
  id: string;
  name: string;
  alive: boolean;
  circle: HeirCircle | 'deceased';
  x: number;
  y: number;
}

export interface TreeEdge {
  /** מזהי ההורים שמהם יורד הקו */
  parents: string[];
  child: string | null;
  points: [number, number][];
}

export interface Tree {
  nodes: TreeNode[];
  edges: TreeEdge[];
  width: number;
  height: number;
}

const rowY = (row: number) => TOP + row * ROW_H;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

const groupWidth = (people: Person[]): number =>
  people.length === 0 ? 0 : sum(people.map(subtreeWidth)) + GAP * (people.length - 1);

const subtreeWidth = (p: Person): number => Math.max(NODE_W, p.alive ? 0 : groupWidth(p.children));

/** מיקום הצמתים: צד האם משמאל, צד האב מימין, ושורה לכל דור */
export function layoutTree({ family: f, spouse }: CalcInput): Tree {
  const nodes: TreeNode[] = [];
  const edges: TreeEdge[] = [];
  const xOf = new Map<string, number>();

  const node = (id: string, name: string, alive: boolean, circle: TreeNode['circle'], x: number, row: number) => {
    nodes.push({ id, name, alive, circle, x, y: rowY(row) });
    xOf.set(id, x);
  };

  /** קו מההורה (או מאמצע זוג הורים) אל כל אחד מהילדים */
  const connect = (parents: string[], children: string[], childRow: number, offset = 0) => {
    if (children.length === 0) return;
    const px = sum(parents.map((p) => xOf.get(p)!)) / parents.length;
    const startY = rowY(childRow - 1) + (parents.length > 1 ? NODE_H / 2 : NODE_H);
    const busY = rowY(childRow) - 26 + offset;
    for (const c of children) {
      const cx = xOf.get(c)!;
      edges.push({ parents, child: c, points: [[px, startY], [px, busY], [cx, busY], [cx, rowY(childRow)]] });
    }
  };

  const placeGroup = (people: Person[], left: number, row: number, circle: HeirCircle) => {
    let x = left;
    for (const p of people) {
      const w = subtreeWidth(p);
      node(p.id, p.name, p.alive, circle, x + w / 2, row);
      if (!p.alive && p.children.length > 0) {
        placeGroup(p.children, x + (w - groupWidth(p.children)) / 2, row + 1, circle);
        connect([p.id], p.children.map((c) => c.id), row + 1);
      }
      x += w + GAP;
    }
  };

  let cursor = 0;
  const block = (people: Person[], row: number, circle: HeirCircle): number | null => {
    if (people.length === 0) return null;
    const w = groupWidth(people);
    placeGroup(people, cursor, row, circle);
    const center = cursor + w / 2;
    cursor += w + GAP * 2;
    return center;
  };

  // צד האם
  const h = f.halfUncles;
  block([...h.mgm, ...h.mgf, ...f.maternalUncles], 1, 3);
  const maternalHalfX = block(f.maternalHalf, 2, 2);

  // מרכז: אחים מלאים, המוריש ובן הזוג, ילדים
  const hasSpouse = spouse.status !== 'none';
  const childrenW = groupWidth(f.children);
  const coupleW = hasSpouse ? NODE_W * 2 + GAP : NODE_W;
  const selfW = Math.max(childrenW, coupleW);
  const siblingsW = groupWidth(f.fullSiblings);
  const contentW = selfW + (siblingsW ? siblingsW + GAP * 2 : 0);
  const centerW = Math.max(contentW, NODE_W * 3 + GAP * 4);
  const centerLeft = cursor;
  let x = centerLeft + (centerW - contentW) / 2;
  if (siblingsW) {
    placeGroup(f.fullSiblings, x, 2, 2);
    x += siblingsW + GAP * 2;
  }
  const selfCenter = x + selfW / 2;
  const deceasedX = hasSpouse ? selfCenter + (NODE_W + GAP) / 2 : selfCenter;
  node('deceased', 'מי שנפטר/ה', false, 'deceased', deceasedX, 2);
  if (hasSpouse) {
    node('spouse', isLegalSpouse(spouse) ? 'זוג מהנישואים' : 'בן/בת הזוג', true, 0, deceasedX - NODE_W - GAP, 2);
    const y = rowY(2) + NODE_H / 2;
    edges.push({ parents: ['deceased'], child: null, points: [[deceasedX, y], [deceasedX - NODE_W - GAP, y]] });
  }
  if (f.children.length > 0) {
    placeGroup(f.children, selfCenter - childrenW / 2, 3, 1);
    connect(['deceased'], f.children.map((c) => c.id), 3);
  }
  cursor = centerLeft + centerW + GAP * 2;

  // צד האב
  const paternalHalfX = block(f.paternalHalf, 2, 2);
  block([...f.paternalUncles, ...h.pgf, ...h.pgm], 1, 3);

  // הורים
  node('mother', 'אמא', f.motherAlive, 2, maternalHalfX ?? centerLeft + NODE_W / 2, 1);
  node('father', 'אבא', f.fatherAlive, 2, paternalHalfX ?? centerLeft + centerW - NODE_W / 2, 1);
  const bar = (a: string, b: string, row: number) => {
    const y = rowY(row) + NODE_H / 2;
    edges.push({ parents: [a, b], child: null, points: [[xOf.get(a)!, y], [xOf.get(b)!, y]] });
  };
  bar('mother', 'father', 1);
  connect(['mother', 'father'], [...f.fullSiblings.map((s) => s.id), 'deceased'], 2);
  connect(['mother'], f.maternalHalf.map((s) => s.id), 2, 10);
  connect(['father'], f.paternalHalf.map((s) => s.id), 2, 10);

  // סבים וסבתות
  const couple = (keys: [GrandparentKey, GrandparentKey], parent: string, uncles: Person[]) => {
    const xs = [parent, ...uncles.map((u) => u.id)].map((id) => xOf.get(id)!);
    const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    keys.forEach((key, i) => node(key, GRANDPARENT_NAMES[key], f.grandparentsAlive[key], 3, mid + (i ? 1 : -1) * ((NODE_W + GAP) / 2), 0));
    bar(keys[0], keys[1], 0);
    connect(keys, [...uncles.map((u) => u.id), parent], 1);
  };
  couple(['mgm', 'mgf'], 'mother', f.maternalUncles);
  couple(['pgf', 'pgm'], 'father', f.paternalUncles);
  for (const key of GRANDPARENT_KEYS) connect([key], h[key].map((u) => u.id), 1, 10);

  // הזזה לתוך גבולות הציור
  const minX = Math.min(...nodes.map((n) => n.x)) - NODE_W / 2 - 8;
  const maxX = Math.max(...nodes.map((n) => n.x)) + NODE_W / 2 + 8;
  for (const n of nodes) n.x -= minX;
  for (const e of edges) e.points = e.points.map(([px, py]) => [px - minX, py]);
  return { nodes, edges, width: maxX - minX, height: Math.max(...nodes.map((n) => n.y)) + NODE_H + 16 };
}
