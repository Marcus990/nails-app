/** Label of a cell whose colour is not known yet. */
export const UNKNOWN = 255;

export type Component = { label: number; cells: number[] };

export type Components = {
  /** Component index per cell, or -1 for cells that were left out. */
  ids: Int32Array;
  list: Component[];
};

/** Calls `visit` for the up to four cells that share a side with `cell`. */
export function forEachNeighbor(
  cell: number,
  width: number,
  size: number,
  visit: (neighbor: number) => void,
): void {
  const column = cell % width;
  if (column > 0) visit(cell - 1);
  if (column < width - 1) visit(cell + 1);
  if (cell >= width) visit(cell - width);
  if (cell + width < size) visit(cell + width);
}

/** Groups touching cells with equal labels, in reading order. `UNKNOWN` cells are left out. */
export function findComponents(labels: Uint8Array, width: number): Components {
  const ids = new Int32Array(labels.length).fill(-1);
  const list: Component[] = [];
  for (let start = 0; start < labels.length; start++) {
    const label = labels[start] ?? UNKNOWN;
    if (label === UNKNOWN || ids[start] !== -1) continue;
    const id = list.length;
    const cells = [start];
    ids[start] = id;
    // `cells` grows while it is walked, so it doubles as the queue.
    for (let next = 0; next < cells.length; next++) {
      forEachNeighbor(cells[next] ?? start, width, labels.length, (neighbor) => {
        if (ids[neighbor] !== -1 || labels[neighbor] !== label) return;
        ids[neighbor] = id;
        cells.push(neighbor);
      });
    }
    list.push({ label, cells });
  }
  return { ids, list };
}

/** Gives every unknown cell the label of its nearest known cell. Returns a new array. */
export function fillUnknown(labels: Uint8Array, width: number): Uint8Array {
  const result = labels.slice();
  const queue: number[] = [];
  labels.forEach((label, cell) => {
    if (label !== UNKNOWN) queue.push(cell);
  });
  for (let next = 0; next < queue.length; next++) {
    const cell = queue[next] ?? 0;
    const label = result[cell] ?? UNKNOWN;
    forEachNeighbor(cell, width, labels.length, (neighbor) => {
      if (result[neighbor] !== UNKNOWN) return;
      result[neighbor] = label;
      queue.push(neighbor);
    });
  }
  return result;
}

/** Copies labels, making cells outside the mask unknown. */
export function maskLabels(labels: Uint8Array, mask: Uint8Array): Uint8Array {
  return labels.map((label, cell) => (mask[cell] === 1 ? label : UNKNOWN));
}
