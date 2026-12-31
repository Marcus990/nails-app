import { hexToLab } from './color';
import { nameColors } from './colorNames';

it.each([
  ['#F6D3D8', 'Milky pink'],
  ['#1A2B4D', 'Navy'],
  ['#FFFFFF', 'White'],
  ['#0A0A0A', 'Black'],
  ['#C01530', 'Cherry red'],
])('calls %s %s', (hex, name) => {
  expect(nameColors([hexToLab(hex)])).toEqual([name]);
});

it('numbers colours that would share a name', () => {
  expect(nameColors(['#1A2B4D', '#FFFFFF', '#1C2947'].map(hexToLab))).toEqual([
    'Navy',
    'White',
    'Navy 2',
  ]);
});
