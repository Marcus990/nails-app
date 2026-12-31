import { formatDuration, spokenDuration, toolNames, toolsForSteps } from './labels';

describe('toolNames', () => {
  it('gives every tool its own name', () => {
    const names = Object.values(toolNames);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe('toolsForSteps', () => {
  it('lists each tool once, in the order it is first needed', () => {
    const steps = [
      { tool: 'polish-brush' },
      { tool: 'sponge' },
      { tool: 'dotting-tool' },
      { tool: 'sponge' },
      { tool: 'polish-brush' },
    ] as const;
    expect(toolsForSteps(steps)).toEqual(['polish-brush', 'sponge', 'dotting-tool']);
  });

  it('is empty without steps', () => {
    expect(toolsForSteps([])).toEqual([]);
  });
});

describe('durations', () => {
  it.each([
    [0, '0 min', '0 minutes'],
    [1, '1 min', '1 minute'],
    [50, '50 min', '50 minutes'],
    [59.6, '1 hr', '1 hour'],
    [60, '1 hr', '1 hour'],
    [75, '1 hr 15 min', '1 hour 15 minutes'],
    [121, '2 hr 1 min', '2 hours 1 minute'],
  ])('writes and speaks %s minutes', (minutes, written, spoken) => {
    expect(formatDuration(minutes)).toBe(written);
    expect(spokenDuration(minutes)).toBe(spoken);
  });
});
