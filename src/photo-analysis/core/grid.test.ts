import { fillUnknown, findComponents, maskLabels, UNKNOWN } from './grid';

const _ = UNKNOWN;

describe('findComponents', () => {
  it('groups cells that share a side, but not a corner', () => {
    // 1 0 1
    // 1 0 0
    // 0 _ 1
    const labels = Uint8Array.from([1, 0, 1, 1, 0, 0, 0, _, 1]);
    const { ids, list } = findComponents(labels, 3);
    expect(list.map(({ label, cells }) => [label, cells.length])).toEqual([
      [1, 2],
      [0, 3],
      [1, 1],
      [0, 1],
      [1, 1],
    ]);
    expect(ids[7]).toBe(-1);
  });
});

describe('fillUnknown', () => {
  it('uses the nearest label and leaves the input alone', () => {
    const labels = Uint8Array.from([1, _, _, _, _, 2]);
    expect([...fillUnknown(labels, 6)]).toEqual([1, 1, 1, 2, 2, 2]);
    expect(labels[1]).toBe(UNKNOWN);
  });

  it('leaves a grid with no labels unknown', () => {
    expect([...fillUnknown(Uint8Array.from([_, _]), 2)]).toEqual([_, _]);
  });
});

it('maskLabels hides cells outside the nail', () => {
  expect([...maskLabels(Uint8Array.from([1, 2]), Uint8Array.from([0, 1]))]).toEqual([_, 2]);
});
