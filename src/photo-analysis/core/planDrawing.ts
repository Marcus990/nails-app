import { maskLabels } from './grid';
import { cellsOf } from './markCells';
import type { DrawnShape } from './nailDrawing';
import { MAX_DOT_RADIUS, MAX_LINE_THICKNESS, measureShape } from './shapeFeatures';
import { chooseTechnique } from './techniques';
import { addTo, byTotal, paletteOf, type Totals } from './totals';
import type {
  DrawnAnalysis,
  PaintedNail,
  PaintedRegion,
  PaintingStep,
  PhotoAnalysis,
  Technique,
} from './types';

/** A shape on a nail, with what has to be painted before it. */
type Task = {
  label: number;
  technique: Technique;
  region: PaintedRegion;
  size: number;
  after: ReadonlySet<Task>;
};

/** What is left to do in one colour with one tool, and which of it can be done now. */
type Group = { ready: Task[]; waiting: number; size: number };

function techniqueFor(
  mark: DrawnShape['mark'],
  cells: readonly number[],
  { mask, gridWidth }: PaintedNail,
): Technique {
  if (mark.kind === 'dots' && mark.radius <= MAX_DOT_RADIUS) return 'dots';
  if (mark.kind === 'stroke' && mark.points.length > 1 && mark.width <= MAX_LINE_THICKNESS)
    return 'lines';
  const filled = new Uint8Array(mask.length);
  cells.forEach((cell) => (filled[cell] = 1));
  // Whoever drew it would have used a dot if it were one, so a roundish area is not dotted on.
  return chooseTechnique({ ...measureShape(filled, mask, gridWidth), dotShare: 0 });
}

/** Paints a nail shape by shape. Leaves out shapes that would change nothing. */
function paintNail(nail: PaintedNail): { labels: Uint8Array; tasks: Task[] } {
  const { frameId, finger, mask, gridWidth, base, shapes } = nail;
  const labels = maskLabels(new Uint8Array(mask.length).fill(base), mask);
  const top: (Task | undefined)[] = [];
  const tasks: Task[] = [];
  shapes.forEach(({ label, mark }) => {
    const cells = cellsOf(mark, mask, gridWidth);
    if (cells.every((cell) => labels[cell] === label)) return;
    // Only the shape right below matters, as that one is already after those below it.
    const after = new Set(cells.flatMap((cell) => top[cell] ?? []));
    const pieceCount = mark.kind === 'dots' ? mark.centers.length : 1;
    const technique = techniqueFor(mark, cells, nail);
    const region = { frameId, finger, mark, pieceCount };
    const task: Task = { label, technique, region, size: cells.length, after };
    tasks.push(task);
    cells.forEach((cell) => {
      labels[cell] = label;
      top[cell] = task;
    });
  });
  return { labels, tasks };
}

const keyOf = ({ label, technique }: Task) => `${label} ${technique}`;

/** Groups tasks by colour and tool. A task is ready once all it covers is done or in its group. */
function groupTasks(tasks: readonly Task[], done: ReadonlySet<Task>): Group[] {
  const groups = new Map<string, Group>();
  const ready = new Set<Task>();
  tasks.forEach((task) => {
    const key = keyOf(task);
    const group = groups.get(key) ?? { ready: [], waiting: 0, size: 0 };
    groups.set(key, group);
    group.size += task.size;
    const isReady = [...task.after].every(
      (earlier) => done.has(earlier) || (ready.has(earlier) && keyOf(earlier) === key),
    );
    if (isReady) {
      group.ready.push(task);
      ready.add(task);
    } else group.waiting++;
  });
  return [...groups.values()];
}

/** Groups that can be finished come first, so that few need a second step. Then larger ones. */
const compareGroups = (a: Group, b: Group) =>
  Number(a.waiting > 0) - Number(b.waiting > 0) || b.size - a.size;

/** Paints each colour and tool in as few steps as what lies on top of what allows. */
function planTasks(tasks: readonly Task[]): Task[][] {
  const done = new Set<Task>();
  const steps: Task[][] = [];
  let left = tasks;
  while (left.length > 0) {
    const [next] = groupTasks(left, done)
      .filter(({ ready }) => ready.length > 0)
      .sort(compareGroups);
    if (!next) break;
    next.ready.forEach((task) => done.add(task));
    steps.push(next.ready);
    left = left.filter((task) => !done.has(task));
  }
  return steps;
}

function planBases(nails: readonly PaintedNail[], idOf: (label: number) => string): PaintingStep[] {
  const areas: Totals = new Map();
  nails.forEach(({ base, mask }) =>
    addTo(
      areas,
      base,
      mask.reduce((sum, inside) => sum + inside, 0),
    ),
  );
  return byTotal(areas).map((label) => ({
    id: `${idOf(label)}-base`,
    swatchId: idOf(label),
    technique: 'base',
    regions: nails
      .filter(({ base }) => base === label)
      .map(({ frameId, finger }) => ({
        frameId,
        finger,
        mark: { kind: 'fill' },
        pieceCount: 1,
      })),
  }));
}

/** Derives everything that depends on the shapes, so edits only have to change shapes. */
export function assembleDrawing(
  colors: PhotoAnalysis['colors'],
  nails: PaintedNail[],
): DrawnAnalysis {
  const idOf = (label: number) => colors[label]?.id ?? '';
  const painted = nails.map(paintNail);
  const visits = new Map<string, number>();
  const details = planTasks(painted.flatMap(({ tasks }) => tasks)).flatMap((group) => {
    const [first] = group;
    if (!first) return [];
    const swatchId = idOf(first.label);
    const name = `${swatchId}-${first.technique}`;
    const visit = (visits.get(name) ?? 0) + 1;
    visits.set(name, visit);
    return {
      id: visit === 1 ? name : `${name}-${visit}`,
      swatchId,
      technique: first.technique,
      regions: group.map(({ region }) => region),
    };
  });
  return {
    source: 'drawn',
    colors,
    nails,
    palette: paletteOf(
      colors,
      painted.map(({ labels }) => labels),
    ),
    steps: [...planBases(nails, idOf), ...details],
  };
}
