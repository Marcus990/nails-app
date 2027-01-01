import { formatDuration, listTools, spokenDuration, toolNames, toolsForSteps } from './labels';
import type { Step } from './types';

describe('toolNames', () => {
  it('gives every tool its own name', () => {
    const names = Object.values(toolNames);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe('toolsForSteps', () => {
  it('lists each tool once, in the order it is first needed', () => {
    const steps = [
      { tools: ['polish-brush'] },
      { tools: ['sponge'] },
      { tools: ['dotting-tool', 'polish-brush'] },
      { tools: ['sponge'] },
      { tools: ['polish-brush'] },
    ] satisfies Pick<Step, 'tools'>[];
    expect(toolsForSteps(steps)).toEqual(['polish-brush', 'sponge', 'dotting-tool']);
  });

  it('is empty without steps', () => {
    expect(toolsForSteps([])).toEqual([]);
  });
});

describe('listTools', () => {
  it('names one tool, or several on one line', () => {
    expect(listTools(['sponge'])).toBe('Makeup sponge');
    expect(listTools(['liner-brush', 'dotting-tool'])).toBe('Thin liner brush, dotting tool');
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
