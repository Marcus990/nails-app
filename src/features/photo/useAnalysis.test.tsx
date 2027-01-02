import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { analyzeNailsInParts, loadPixels, type PhotoAnalysis } from '@/photo-analysis';

import { PhotoArtistProvider, type PhotoArtist } from './photoArtist';
import { photoDraftReducer } from './photoDraft';
import { useAnalysis } from './useAnalysis';

jest.mock('@/photo-analysis', () => ({
  ...jest.requireActual('@/photo-analysis'),
  loadPixels: jest.fn(),
  analyzeNailsInParts: jest.fn(),
}));

const draft = photoDraftReducer(undefined, {
  type: 'photoChosen',
  id: 'draft',
  photo: { uri: 'file:///hand.jpg', width: 300, height: 400 },
})!;
const traced: PhotoAnalysis = { source: 'traced', colors: [], palette: [], nails: [], steps: [] };
const answer = {
  colors: [{ name: 'red', hex: '#B3122D' }],
  nails: draft.frames.map(({ finger }) => ({ finger, base: 'red', shapes: [] })),
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(loadPixels).mockResolvedValue({ width: 0, height: 0, data: new Uint8Array() });
  jest.mocked(analyzeNailsInParts).mockResolvedValue(traced);
});

async function renderAnalysis(redraw?: PhotoArtist['redraw'], input = draft) {
  const artist = redraw && { redraw, findNails: jest.fn(), photoUse: { summary: '', detail: '' } };
  const dispatch = jest.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <PhotoArtistProvider value={artist}>{children}</PhotoArtistProvider>
  );
  const view = await renderHook(() => useAnalysis(input, dispatch), { wrapper });
  return { ...view, dispatch };
}

const foundBy = (dispatch: jest.Mock) => dispatch.mock.calls[0]?.[0].analysis.source;

describe('useAnalysis', () => {
  it('uses what the artist draws, without analysing the photo on the phone', async () => {
    const artist = jest.fn<Promise<unknown>, Parameters<PhotoArtist['redraw']>>();
    artist.mockResolvedValue(answer);
    const { dispatch } = await renderAnalysis(artist);
    await waitFor(() => expect(foundBy(dispatch)).toBe('drawn'));
    expect(artist.mock.calls[0]?.[0]).toMatchObject({
      photo: draft.photo,
      frames: draft.frames,
      level: 'faithful',
    });
    expect(loadPixels).not.toHaveBeenCalled();
  });

  it('shows the nails that are ready while the others are still being drawn', async () => {
    const artist = jest.fn<Promise<unknown>, Parameters<PhotoArtist['redraw']>>();
    artist.mockReturnValue(new Promise(() => {}));
    const { dispatch, result } = await renderAnalysis(artist);
    await waitFor(() => expect(artist).toHaveBeenCalled());
    const report = (drawing: unknown) => artist.mock.calls[0]?.[0].onProgress?.(drawing);
    await act(async () => report('half a drawing'));
    expect(result.current.soFar).toBeUndefined();
    await act(async () => report({ ...answer, nails: answer.nails.slice(1, 3) }));
    const fingers = answer.nails.slice(1, 3).map(({ finger }) => finger);
    expect(result.current.soFar?.nails.map(({ finger }) => finger)).toEqual(fingers);
    expect(dispatch).not.toHaveBeenCalled();
  });

  it.each<[string, PhotoArtist['redraw'] | undefined]>([
    ['there is no artist', undefined],
    ['the artist fails', () => Promise.reject(new Error('offline'))],
    ['the answer makes no sense', async () => 'red nails'],
    ['the answer misses a nail', async () => ({ ...answer, nails: answer.nails.slice(1) })],
  ])('analyses the photo on the phone when %s', async (_, artist) => {
    const { dispatch, result } = await renderAnalysis(artist);
    await waitFor(() => expect(foundBy(dispatch)).toBe('traced'));
    expect(result.current.problem).toBeUndefined();
  });

  it('does not pass off the work of the phone as an easier version', async () => {
    const artist = jest.fn<Promise<unknown>, Parameters<PhotoArtist['redraw']>>();
    artist.mockRejectedValue(new Error('offline'));
    const { dispatch, result } = await renderAnalysis(artist, { ...draft, level: 'easier' });
    await waitFor(() => expect(result.current.problem).toBe('no-easier-version'));
    expect(artist.mock.calls[0]?.[0].level).toBe('easier');
    expect(dispatch).not.toHaveBeenCalled();
    expect(loadPixels).not.toHaveBeenCalled();
  });

  it('stops asking when the user leaves', async () => {
    let asked: AbortSignal | undefined;
    const artist: PhotoArtist['redraw'] = (_, signal) => {
      asked = signal;
      return new Promise((_resolve, reject) => signal.addEventListener('abort', reject));
    };
    const { dispatch, unmount } = await renderAnalysis(artist);
    await waitFor(() => expect(asked).toBeDefined());
    await unmount();
    expect(asked?.aborted).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(dispatch).not.toHaveBeenCalled();
    expect(loadPixels).not.toHaveBeenCalled();
  });
});
