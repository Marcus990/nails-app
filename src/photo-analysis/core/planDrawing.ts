import { maskLabels } from './grid';
import { cellsOf } from './markCells';
import type { DrawnPaint } from './nailDrawing';
import { planBases } from './planBases';
import { MAX_DOT_RADIUS, MAX_LINE_THICKNESS, measureShape } from './shapeFeatures';
import { chooseTechnique } from './techniques';
import { paletteOf } from './totals';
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
  region: PaintedRegion;
  size: number;
  after: ReadonlySet<Task>;
};

/** What is left to do in one colour, and which of it can be done now. */
type Group = { ready: Task[]; waiting: number; size: number };

function techniqueFor(
  { mark, fade }: DrawnPaint,
  cells: readonly number[],
  { mask, gridWidth }: PaintedNail,
): Technique {
  if (fade) return 'fade';
  if (mark.kind === 'dots' && mark.radius <= MAX_DOT_RADIUS) return 'dots';
  if (mark.kind === 'stroke' && mark.points.length > 1 && mark.width <= MAX_LINE_THICKNESS)
    return 'lines';
  const filled = new Uint8Array(mask.length);
  cells.forEach((cell) => (filled[cell] = 1));
  // Whoever drew it would have used a dot if it were one, so a roundish area is not dotted on.
  return chooseTechnique({ ...measureShape(filled, mask, gridWidth), dotShare: 0 });
}

/** Paints a nail shape by shape. Leaves out shapes that would change nothing. */
function paintNail(
  nail: PaintedNail,
  idOf: (label: number) => string,
): { labels: Uint8Array; tasks: Task[] } {
  const { frameId, finger, mask, gridWidth, base, shapes } = nail;
  const labels = maskLabels(new Uint8Array(mask.length).fill(base), mask);
  const top: (Task | undefined)[] = [];
  const tasks: Task[] = [];
  shapes.forEach(({ label, ...paint }) => {
    const { covered, showing } = cellsOf(paint, mask, gridWidth);
    if (covered.every((cell) => labels[cell] === label)) return;
    // Only the shape right below matters, as that one is already after those below it.
    const after = new Set(covered.flatMap((cell) => top[cell] ?? []));
    const { mark } = paint;
    const pieceCount = mark.kind === 'dots' ? mark.centers.length : 1;
    const technique = techniqueFor(paint, covered, nail);
    const region = { frameId, finger, swatchId: idOf(label), technique, pieceCount, ...paint };
    const task: Task = { region, size: covered.length, after };
    tasks.push(task);
    covered.forEach((cell) => (top[cell] = task));
    showing.forEach((cell) => (labels[cell] = label));
  });
  return { labels, tasks };
}

/** Groups tasks by colour. A task is ready once all it covers is done or in its group. */
function groupTasks(tasks: readonly Task[], done: ReadonlySet<Task>): Group[] {
  const groups = new Map<string, Group>();
  const ready = new Set<Task>();
  tasks.forEach((task) => {
    const { swatchId } = task.region;
    const group = groups.get(swatchId) ?? { ready: [], waiting: 0, size: 0 };
    groups.set(swatchId, group);
    group.size += task.size;
    const isReady = [...task.after].every(
      (earlier) =>
        done.has(earlier) || (ready.has(earlier) && earlier.region.swatchId === swatchId),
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

/** Paints a colour in one go, and comes back to it only where another colour has to go in between. */
function planTasks(tasks: readonly Task[]): PaintingStep[] {
  const done = new Set<Task>();
  const steps: PaintingStep[] = [];
  const visits = new Map<string, number>();
  let left = tasks;
  while (left.length > 0) {
    const [next] = groupTasks(left, done)
      .filter(({ ready }) => ready.length > 0)
      .sort(compareGroups);
    const first = next?.ready[0];
    if (!next || !first) break;
    next.ready.forEach((task) => done.add(task));
    const { swatchId } = first.region;
    const visit = (visits.get(swatchId) ?? 0) + 1;
    visits.set(swatchId, visit);
    steps.push({ id: `${swatchId}-${visit}`, regions: next.ready.map(({ region }) => region) });
    left = left.filter((task) => !done.has(task));
  }
  return steps;
}

/** Derives everything that depends on the shapes, so edits only have to change shapes. */
export function assembleDrawing(
  colors: PhotoAnalysis['colors'],
  nails: PaintedNail[],
): DrawnAnalysis {
  const idOf = (label: number) => colors[label]?.id ?? '';
  const painted = nails.map((nail) => paintNail(nail, idOf));
  return {
    source: 'drawn',
    colors,
    nails,
    palette: paletteOf(
      colors,
      painted.map(({ labels }) => labels),
    ),
    steps: [
      planBases(nails.map(({ base, ...nail }) => ({ ...nail, swatchId: idOf(base) }))),
      ...planTasks(painted.flatMap(({ tasks }) => tasks)),
    ],
  };
}
