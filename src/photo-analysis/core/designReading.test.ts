import { parseDesignReading, type DesignReading } from './index';

const reading: DesignReading = {
  title: 'Snowman',
  shape: 'round',
  skin: ['#D9A080'],
  colors: [
    { name: 'cream', hex: '#E6E0D2' },
    { name: 'black', hex: '#15100D' },
    { name: 'orange', hex: '#F2600F' },
  ],
  nails: [
    {
      finger: 'index',
      base: 'cream',
      details: [
        { color: 'black' },
        { color: 'orange', areas: [{ left: 0.2, top: 0.5, right: 0.6, bottom: 0.6 }] },
      ],
    },
    { finger: 'ring', base: 'black', details: [] },
  ],
};

/** The reading with its first nail changed. */
const withNail = (changes: object) => ({
  ...reading,
  nails: [{ ...reading.nails[0], ...changes }, reading.nails[1]],
});

const withAreas = (areas: unknown) => withNail({ details: [{ color: 'orange', areas }] });

describe('parseDesignReading', () => {
  it('accepts a complete reading', () => {
    expect(parseDesignReading(JSON.parse(JSON.stringify(reading)))).toEqual(reading);
  });

  it('keeps areas on the nail and the right way round', () => {
    const parsed = parseDesignReading(
      withAreas([{ left: 1.1, top: -0.1, right: 0.4, bottom: 0.3 }]),
    );
    expect(parsed?.nails[0]?.details[0]?.areas).toEqual([
      { left: 0.4, top: 0, right: 1, bottom: 0.3 },
    ]);
  });

  it('takes an empty list of areas as anywhere on the nail', () => {
    expect(parseDesignReading(withAreas([]))?.nails[0]?.details).toEqual([{ color: 'orange' }]);
  });

  it.each([
    ['nothing', undefined],
    ['text', 'a snowman'],
    ['a missing part', { ...reading, nails: undefined }],
    ['an unknown nail shape', { ...reading, shape: 'oval' }],
    ['a colour that is not a hex code', { ...reading, skin: ['tan'] }],
    ['no colours', { ...reading, colors: [], nails: [] }],
    ['two colours with one name', { ...reading, colors: [...reading.colors, reading.colors[0]] }],
    ['a finger twice', { ...reading, nails: [reading.nails[0], reading.nails[0]] }],
    ['a base that is not in the colours', withNail({ base: 'teal' })],
    ['a detail that is not in the colours', withNail({ details: [{ color: 'teal' }] })],
    ['a detail in the base colour', withNail({ details: [{ color: 'cream' }] })],
    ['an area without a side', withAreas([{ left: 0, top: 0, right: 1 }])],
    ['an area that is not a number', withAreas([{ left: 0, top: 0, right: 1, bottom: NaN }])],
    [
      'far too many colours',
      {
        ...reading,
        colors: Array.from({ length: 40 }, (_, index) => ({ name: `${index}`, hex: '#000000' })),
        nails: [],
      },
    ],
    [
      'far too many areas',
      withAreas(Array.from({ length: 500 }, () => ({ left: 0, top: 0, right: 1, bottom: 1 }))),
    ],
  ])('rejects %s', (_, value) => {
    expect(parseDesignReading(value)).toBeUndefined();
  });
});
