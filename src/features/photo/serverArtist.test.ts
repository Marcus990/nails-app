import { Skia } from '@shopify/react-native-skia';

import {
  CHECKING_PATH,
  DRAWING_PATH,
  FINDING_PATH,
  isCheckingRequest,
  isDrawingRequest,
  isFindingRequest,
} from '@/drawing-service';

import { photoDraftReducer } from './photoDraft';
import { configuredArtist, createServerArtist } from './serverArtist';

jest.mock('@shopify/react-native-skia', () => ({
  ImageFormat: { JPEG: 3 },
  Skia: { Data: { fromURI: jest.fn() }, Image: { MakeImageFromEncoded: jest.fn() } },
}));
jest.mock('./nailCutout', () => ({
  drawNailCutout: () => ({
    encodeToBase64: () => 'aGVsbG8=',
    width: () => 300,
    height: () => 520,
  }),
}));

jest.mock('./drawnNail', () => ({
  drawDrawnNail: () => ({
    encodeToBase64: () => 'ZHJhd24=',
    width: () => 300,
    height: () => 520,
  }),
}));
jest.mock('./smallPhoto', () => ({
  drawSmallPhoto: () => ({
    encodeToBase64: () => 'cGhvdG8=',
    width: () => 750,
    height: () => 1000,
  }),
}));

const { photo, frames } = photoDraftReducer(undefined, {
  type: 'photoChosen',
  id: 'draft',
  photo: { uri: 'file:///hand.jpg', width: 300, height: 400 },
})!;
const serverArtist = createServerArtist('claude');
const signal = new AbortController().signal;
const dispose = jest.fn();
const fetched = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  globalThis.fetch = fetched;
  fetched.mockResolvedValue({ ok: true, json: async () => ({ colors: [] }) });
  jest.mocked(Skia.Data.fromURI).mockResolvedValue({} as never);
  jest.mocked(Skia.Image.MakeImageFromEncoded).mockReturnValue({ dispose } as never);
});

describe('serverArtist', () => {
  it('sends only the nails and their fingers, and returns the answer', async () => {
    await expect(serverArtist.redraw({ photo, frames, level: 'easier' }, signal)).resolves.toEqual({
      colors: [],
    });
    const [path, init] = fetched.mock.calls[0];
    expect(path).toBe(DRAWING_PATH);
    expect(init.signal).toBe(signal);
    const sent = JSON.parse(init.body);
    expect(isDrawingRequest(sent)).toBe(true);
    const fingers = ['index', 'middle', 'ring', 'pinky'];
    expect(sent).toEqual({
      level: 'easier',
      nails: fingers.map((finger) => ({ finger, image: 'aGVsbG8=', width: 300, height: 520 })),
    });
    expect(dispose).toHaveBeenCalled();
  });

  describe('looking a drawing over', () => {
    const drawingIn = (hex: string, count = frames.length) => ({
      colors: [{ name: 'red', hex }],
      nails: frames.slice(0, count).map(({ finger }) => ({ finger, base: 'red', shapes: [] })),
    });
    const first = drawingIn('#B3122D');
    const corrected = drawingIn('#C4124F');
    const answers = (...bodies: unknown[]) =>
      bodies.forEach((body) => fetched.mockResolvedValueOnce({ ok: true, json: async () => body }));
    const redraw = () => serverArtist.redraw({ photo, frames, level: 'easier' }, signal);

    it('shows the artist what it drew, and returns the correction', async () => {
      answers(first, corrected);
      await expect(redraw()).resolves.toEqual(corrected);
      const [path, init] = fetched.mock.calls[1];
      expect(path).toBe(CHECKING_PATH);
      expect(init.signal).toBe(signal);
      const sent = JSON.parse(init.body);
      expect(isCheckingRequest(sent)).toBe(true);
      expect(sent).toMatchObject({ level: 'easier', drawing: first });
      expect(sent.nails[0]).toMatchObject({ image: 'aGVsbG8=', drawn: 'ZHJhd24=' });
    });

    it.each(['no', { colors: [], nails: [] }])('keeps the drawing after %j', async (answer) => {
      answers(first, answer);
      await expect(redraw()).resolves.toEqual(first);
    });

    it('keeps the drawing when the check fails', async () => {
      answers(first);
      fetched.mockResolvedValueOnce({ ok: false, status: 503 });
      await expect(redraw()).resolves.toEqual(first);
    });

    it('does not check a drawing that misses a nail', async () => {
      answers(drawingIn('#B3122D', 2));
      await redraw();
      expect(fetched).toHaveBeenCalledTimes(1);
    });
  });

  it('sends the whole photo, made smaller, to find the nails', async () => {
    fetched.mockResolvedValue({ ok: true, json: async () => ({ nails: [] }) });
    await expect(serverArtist.findNails(photo, signal)).resolves.toEqual({ nails: [] });
    const [path, init] = fetched.mock.calls[0];
    expect(path).toBe(FINDING_PATH);
    expect(init.signal).toBe(signal);
    const sent = JSON.parse(init.body);
    expect(isFindingRequest(sent)).toBe(true);
    expect(sent).toEqual({ photo: { image: 'cGhvdG8=', width: 750, height: 1000 } });
    expect(dispose).toHaveBeenCalled();
  });

  it('rejects when the service cannot find nails', async () => {
    fetched.mockResolvedValue({ ok: false, status: 429 });
    await expect(serverArtist.findNails(photo, signal)).rejects.toThrow('429');
  });

  it('rejects when the service has no drawing', async () => {
    fetched.mockResolvedValue({ ok: false, status: 503 });
    await expect(serverArtist.redraw({ photo, frames, level: 'easier' }, signal)).rejects.toThrow(
      '503',
    );
  });

  it('does not ask when a nail is outside the photo', async () => {
    const outside = frames.map((frame) => ({ ...frame, center: { x: -0.2, y: 0.5 } }));
    await expect(
      serverArtist.redraw({ photo, frames: outside, level: 'faithful' }, signal),
    ).rejects.toThrow();
    expect(fetched).not.toHaveBeenCalled();
  });

  it.each([
    ['gemini', /all of it is sent to Google/],
    ['claude', /all of it is sent to Anthropic/],
    ['claude-code', /sent to Anthropic through Claude Code/],
  ] as const)('says which company gets the pictures with %s', (name, company) => {
    expect(createServerArtist(name).photoUse.detail).toMatch(company);
  });

  it.each([
    ['gemini', /Google/],
    ['claude', /Anthropic/],
    ['claude-code', /Anthropic/],
  ] as const)('names the company in the short line too with %s', (name, company) => {
    expect(createServerArtist(name).photoUse.summary).toMatch(company);
  });

  it('is off unless it is turned on', () => {
    expect(configuredArtist).toBeUndefined();
  });
});
