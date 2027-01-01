import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { StrictMode, type ReactNode } from 'react';

import { buildGuide } from '@/domain/testing/buildGuide';
import type { Guide, Mark, SavedSet } from '@/domain/types';
import { nailSizePresets } from '@/measure';

import { DEFAULT_SETTINGS, LibraryProvider, useLibrary, useSettings } from './index';
import { MemoryStore } from './testing/memoryStore';

const SETS_KEY = 'coat-by-coat/sets';
const SETTINGS_KEY = 'coat-by-coat/settings';
const START = Date.parse('2026-01-01T00:00:00.000Z');
const calibration = { pointsPerMm: 6.1, screenWidthPoints: 393 };
const at = (minute: number) => new Date(START + minute * 60_000).toISOString();

const stored = (data: unknown) => JSON.stringify({ version: 1, data });

function savedSet(id: string, guide: Guide = buildGuide()): SavedSet {
  return { id, guide, completedStepIds: [], createdAt: at(0), updatedAt: at(0) };
}

/** Renders both hooks with a clock that moves a minute per reading and ids set-1, set-2, … */
async function setUp(storage = new MemoryStore()) {
  let minute = 0;
  let id = 0;
  const now = () => new Date(START + minute++ * 60_000);
  const createId = () => `set-${++id}`;
  const LibraryWrapper = ({ children }: { children: ReactNode }) => (
    <StrictMode>
      <LibraryProvider storage={storage} now={now} createId={createId}>
        {children}
      </LibraryProvider>
    </StrictMode>
  );
  const { result } = await renderHook(() => ({ library: useLibrary(), settings: useSettings() }), {
    wrapper: LibraryWrapper,
  });
  await waitFor(() => expect(result.current.library.status).not.toBe('loading'));
  await waitFor(() => expect(result.current.settings.status).not.toBe('loading'));

  return {
    storage,
    library: () => result.current.library,
    settings: () => result.current.settings,
    set: (setId = 'set-1') => result.current.library.getSet(setId)!,
    titles: () => result.current.library.sets.map((set) => set.guide.title),
  };
}

async function setUpWithSet() {
  const app = await setUp();
  await act(async () => void app.library().saveGuide(buildGuide()));
  return app;
}

describe('useLibrary', () => {
  it('saves an independent copy of a guide with its own id', async () => {
    const app = await setUp();
    const guide = buildGuide();
    let saved: SavedSet | undefined;
    await act(async () => {
      saved = app.library().saveGuide(guide);
    });
    guide.swatches[0]!.hex = '#000000';

    expect(app.library().sets).toEqual([savedSet('set-1')]);
    expect(app.library().getSet('set-1')).toBe(saved);
    expect(app.library().getSet('missing')).toBeUndefined();
  });

  it('refuses to save an invalid guide', async () => {
    const app = await setUp();
    expect(() => app.library().saveGuide(buildGuide({ steps: [] }))).toThrow('invalid guide');
    expect(() => app.library().saveGuide(buildGuide({ minutes: Number.NaN }))).toThrow();
    expect(app.library().sets).toEqual([]);
  });

  it('restores everything after a restart, newest first', async () => {
    const app = await setUp();
    await act(async () => {
      app.library().saveGuide(buildGuide({ title: 'First' }));
      app.library().saveGuide(buildGuide({ title: 'Second' }));
      app.library().completeStep('set-1', 'base');
    });

    const restarted = await setUp(app.storage);
    expect(restarted.titles()).toEqual(['Second', 'First']);
    expect(restarted.library().sets).toEqual(app.library().sets);
    expect(restarted.library().recovery).toBeUndefined();
  });

  it('renames a set, trims the title and ignores a blank one', async () => {
    const app = await setUpWithSet();
    await act(async () => app.library().renameSet('set-1', '  Party nails '));
    expect(app.set().guide.title).toBe('Party nails');
    expect(app.set().createdAt).toBe(at(0));
    expect(app.set().updatedAt).toBe(at(1));

    const before = app.set();
    await act(async () => app.library().renameSet('set-1', '   '));
    expect(app.set()).toBe(before);
  });

  it('deletes a set and puts it back where it was', async () => {
    const app = await setUp();
    await act(async () =>
      ['A', 'B', 'C'].forEach((title) => app.library().saveGuide(buildGuide({ title }))),
    );
    const middle = app.set('set-2');

    let deleted: ReturnType<ReturnType<typeof useLibrary>['deleteSet']>;
    await act(async () => {
      deleted = app.library().deleteSet('set-2');
    });
    expect(app.titles()).toEqual(['C', 'A']);

    await act(async () => {
      app.library().restoreSet(deleted!);
      app.library().restoreSet(deleted!);
    });
    expect(app.titles()).toEqual(['C', 'B', 'A']);
    expect(app.set('set-2')).toBe(middle);
  });

  it('has nothing to undo after deleting an unknown set', async () => {
    const app = await setUpWithSet();
    expect(app.library().deleteSet('missing')).toBeUndefined();
    expect(app.library().sets).toHaveLength(1);
  });

  it('tracks completed steps in guide order', async () => {
    const app = await setUpWithSet();
    await act(async () => {
      app.library().toggleStep('set-1', 'dots');
      app.library().completeStep('set-1', 'base');
      app.library().completeStep('set-1', 'base');
      app.library().toggleStep('set-1', 'missing');
    });
    expect(app.set().completedStepIds).toEqual(['base', 'dots']);

    await act(async () => app.library().toggleStep('set-1', 'base'));
    expect(app.set().completedStepIds).toEqual(['dots']);

    await act(async () => app.library().resetProgress('set-1'));
    expect(app.set().completedStepIds).toEqual([]);
  });

  it('changes one swatch colour and rejects anything that is not a colour', async () => {
    const app = await setUpWithSet();
    await act(async () => app.library().changeSwatchColour('set-1', 'red', { hex: '#102030' }));
    expect(app.set().guide.swatches.map((swatch) => swatch.hex)).toEqual(['#F6CFD8', '#102030']);
    expect(() => app.library().changeSwatchColour('set-1', 'red', { hex: 'blue' })).toThrow(
      'invalid colour',
    );
  });

  it('changes shape and length separately or together', async () => {
    const app = await setUpWithSet();
    await act(async () => app.library().changeOutline('set-1', { shape: 'coffin' }));
    expect(app.set().guide).toMatchObject({ shape: 'coffin', length: 'medium' });
    await act(async () => app.library().changeOutline('set-1', { shape: 'round', length: 'long' }));
    expect(app.set().guide).toMatchObject({ shape: 'round', length: 'long' });
  });

  it('keeps valid sets and backs up the original when one is damaged', async () => {
    const good = savedSet('good');
    const raw = stored([good, { ...savedSet('bad'), guide: { title: 'Half a guide' } }, good]);
    const app = await setUp(new MemoryStore({ [SETS_KEY]: raw }));

    expect(app.library().sets).toEqual([good]);
    const recovery = app.library().recovery!;
    expect(recovery.reason).toBe('partial');
    expect(app.storage.items.get(recovery.backupKey)).toBe(raw);

    await act(async () => app.library().dismissRecovery());
    expect(app.library().recovery).toBeUndefined();
  });

  it.each([
    ['a guide that refers to a missing step', { guide: buildGuide({ steps: [] }) }],
    ['a date that is not a date', { createdAt: 'yesterday' }],
    ['completed steps that are not a list', { completedStepIds: 'base' }],
    ['a shape this version does not know', { guide: { ...buildGuide(), shape: 'hexagon' } }],
  ])('does not load %s', async (_name, damage) => {
    const raw = stored([{ ...savedSet('bad'), ...damage }]);
    const app = await setUp(new MemoryStore({ [SETS_KEY]: raw }));
    expect(app.library().sets).toEqual([]);
    expect(app.library().recovery?.reason).toBe('partial');
  });

  it('opens a set from before a step could use several tools', async () => {
    const { guide, ...set } = savedSet('old');
    const steps = guide.steps.map(({ tools, ...step }) => ({ ...step, tool: tools[0] }));
    const raw = stored([{ ...set, guide: { ...guide, steps } }, 'damaged']);
    const app = await setUp(new MemoryStore({ [SETS_KEY]: raw }));
    expect(app.library().sets).toEqual([savedSet('old')]);
    expect(app.library().recovery?.reason).toBe('partial');
  });

  it('reads back every kind of mark', async () => {
    const center = { x: 0.5, y: 0.5 };
    const triangle = [center, { x: 0.7, y: 0.5 }, { x: 0.6, y: 0.7 }];
    const marks: { [Kind in Mark['kind']]: Extract<Mark, { kind: Kind }> } = {
      fill: { kind: 'fill' },
      french: { kind: 'french', depth: 0.2, style: 'smile' },
      dots: { kind: 'dots', centers: [center], radius: 0.1 },
      stroke: { kind: 'stroke', points: [center], width: 0.1, sharp: true },
      flower: { kind: 'flower', center, radius: 0.2, petals: 5 },
      heart: { kind: 'heart', center, radius: 0.2 },
      star: { kind: 'star', center, radius: 0.2, points: 4 },
      bow: { kind: 'bow', center, radius: 0.2 },
      leaf: { kind: 'leaf', base: center, length: 0.3, angle: 45 },
      checks: { kind: 'checks', columns: 4 },
      bands: { kind: 'bands', direction: 'vertical', count: 3, width: 0.1 },
      blob: { kind: 'blob', points: triangle },
      contour: { kind: 'contour', loops: [triangle] },
    };
    const layers = Object.values(marks).map((mark) => ({
      stepId: 'base',
      swatchId: 'pink',
      mark,
      opacity: 0.5,
      fade: { from: 'tip' as const, extent: 0.4 },
    }));
    const app = await setUp();
    await act(async () => {
      app.library().saveGuide(buildGuide({ nails: [{ finger: 'thumb', layers }] }));
    });

    const restarted = await setUp(app.storage);
    expect(restarted.set().guide.nails[0]!.layers).toEqual(layers);
  });

  it('reports a failed save, keeps the change, and saves on retry', async () => {
    const app = await setUp();
    app.storage.failNextWrite(new Error('Disk full'));
    await act(async () => void app.library().saveGuide(buildGuide()));
    expect(app.library().saveError).toEqual(new Error('Disk full'));
    expect(app.library().sets).toHaveLength(1);

    await act(async () => app.library().retrySave());
    expect(app.library().saveError).toBeUndefined();
    expect((await setUp(app.storage)).library().sets).toHaveLength(1);
  });

  it('reports a failed load, leaves the data alone, and loads on retry', async () => {
    const storage = new MemoryStore({ [SETS_KEY]: stored([savedSet('kept')]) });
    storage.failNextRead();
    const app = await setUp(storage);
    expect(app.library().status).toBe('error');
    expect(() => app.library().saveGuide(buildGuide())).toThrow('before it has loaded');

    await act(async () => app.library().retryLoad());
    expect(app.library().status).toBe('ready');
    expect(app.set('kept')).toBeDefined();
  });
});

describe('useSettings', () => {
  it('starts with gel, medium nails and no calibration', async () => {
    const app = await setUp();
    expect(app.settings().settings).toEqual({
      polishSystem: 'gel',
      nailSizes: nailSizePresets.M,
    });
  });

  it('remembers changes, and calibration can be cleared', async () => {
    const app = await setUp();
    await act(async () => {
      app.settings().updateSettings({ polishSystem: 'regular' });
      app.settings().updateSettings({ calibration });
    });
    const restarted = await setUp(app.storage);
    expect(restarted.settings().settings).toEqual({
      ...DEFAULT_SETTINGS,
      polishSystem: 'regular',
      calibration,
    });

    await act(async () => restarted.settings().updateSettings({ calibration: undefined }));
    expect((await setUp(app.storage)).settings().settings.calibration).toBeUndefined();
  });

  it('refuses invalid values', async () => {
    const app = await setUp();
    expect(() =>
      app.settings().updateSettings({ calibration: { ...calibration, pointsPerMm: 100 } }),
    ).toThrow('invalid settings');
    expect(() =>
      app.settings().updateSettings({ nailSizes: { ...nailSizePresets.M, thumb: 0 } }),
    ).toThrow('invalid settings');
  });

  it('replaces only the damaged setting', async () => {
    const raw = stored({ polishSystem: 'regular', nailSizes: { thumb: 'wide' }, calibration });
    const app = await setUp(new MemoryStore({ [SETTINGS_KEY]: raw }));
    expect(app.settings().settings).toEqual({
      polishSystem: 'regular',
      nailSizes: nailSizePresets.M,
      calibration,
    });
    expect(app.settings().recovery?.reason).toBe('partial');
    expect(app.library().recovery).toBeUndefined();
  });
});

describe('stored calibration', () => {
  it.each([
    ['is a bare number', 6.1],
    ['has no screen width', { pointsPerMm: 6.1 }],
    ['has an impossible screen width', { ...calibration, screenWidthPoints: 0 }],
    ['has an implausible scale', { ...calibration, pointsPerMm: 100 }],
    ['has text for a scale', { ...calibration, pointsPerMm: '6.1' }],
  ])('is dropped when it %s, keeping the other settings', async (_name, damaged) => {
    const raw = stored({ ...DEFAULT_SETTINGS, polishSystem: 'regular', calibration: damaged });
    const app = await setUp(new MemoryStore({ [SETTINGS_KEY]: raw }));
    expect(app.settings().settings).toEqual({ ...DEFAULT_SETTINGS, polishSystem: 'regular' });
    expect(app.settings().recovery?.reason).toBe('partial');
    expect(app.storage.items.get(app.settings().recovery!.backupKey)).toBe(raw);
  });
});

describe('LibraryProvider', () => {
  it('stores on the phone and creates different ids by default', async () => {
    const { result } = await renderHook(() => useLibrary(), { wrapper: LibraryProvider });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(async () => {
      result.current.saveGuide(buildGuide());
      result.current.saveGuide(buildGuide());
    });
    expect(new Set(result.current.sets.map((set) => set.id)).size).toBe(2);
    expect(await AsyncStorage.getItem(SETS_KEY)).toContain(result.current.sets[0]!.id);
  });

  it('is required by the hooks', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(renderHook(() => useLibrary())).rejects.toThrow('LibraryProvider');
  });
});
