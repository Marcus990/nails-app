import { topCoat, withSafetyAdvice } from './sharedSteps';

it('adds the safety advice after a tip, or gives it alone', () => {
  const safety = withSafetyAdvice();
  expect(safety).toMatch(/skin.*lamp time/);
  expect(withSafetyAdvice('Work slowly.')).toBe(`Work slowly. ${safety}`);
});

it('builds a finishing step', () => {
  expect(topCoat('Seal it.')).toMatchObject({ id: 'top-coat', instruction: 'Seal it.' });
});
