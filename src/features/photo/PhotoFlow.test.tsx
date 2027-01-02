import AsyncStorage from '@react-native-async-storage/async-storage';
import { AlphaType, ColorType, Skia } from '@shopify/react-native-skia';
import { act, userEvent } from '@testing-library/react-native';
import { ImageManipulator } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { Linking, StyleSheet } from 'react-native';
import { State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { validateGuide } from '@/domain/validateGuide';
import type { SavedSet } from '@/domain/types';

import type { DragTarget } from './frameGeometry';
import { PhotoArtistProvider, type PhotoArtist } from './photoArtist';
import { DRAG_TEST_ID, handleTestId } from './PhotoStage';

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
}));
jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: jest.fn() },
  SaveFormat: { JPEG: 'jpeg' },
}));

/** The first test also compiles every screen of the app, which is slow without a cache. */
jest.setTimeout(60_000);

const APP_DIR = 'src/app';
const PHOTO = { uri: 'file:///hand.jpg', width: 300, height: 400 };
const PINK = [243, 198, 207];
const RED = [179, 18, 45];
const BLUE = [40, 60, 140];

/** Bands of polish. The middle nail lies across the edge between pink and red. */
function photoPixels(): Uint8Array {
  const { width, height } = PHOTO;
  const data = new Uint8Array(width * height * 4).fill(255);
  for (let pixel = 0; pixel < width * height; pixel++) {
    const x = (pixel % width) / width;
    data.set(x < 0.49 ? PINK : x < 0.76 ? RED : BLUE, pixel * 4);
  }
  return data;
}

function pickerReturns(uri: string | undefined): ImagePicker.ImagePickerResult {
  return uri === undefined
    ? { canceled: true, assets: null }
    : { canceled: false, assets: [{ uri, width: 3000, height: 4000 }] };
}

const saveAsync = jest.fn();

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue(pickerReturns('ph://1'));
  jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValue(pickerReturns('file:///new.jpg'));
  jest
    .mocked(ImagePicker.requestCameraPermissionsAsync)
    .mockResolvedValue({ granted: true } as ImagePicker.CameraPermissionResponse);
  saveAsync.mockResolvedValue(PHOTO);
  jest.mocked(ImageManipulator.manipulate).mockReturnValue({
    renderAsync: async () => ({ saveAsync, release: jest.fn() }),
    release: jest.fn(),
  } as never);

  const image = Skia.Image.MakeImage(
    {
      width: PHOTO.width,
      height: PHOTO.height,
      colorType: ColorType.RGBA_8888,
      alphaType: AlphaType.Unpremul,
    },
    Skia.Data.fromBytes(photoPixels()),
    PHOTO.width * 4,
  );
  const encoded = image!.encodeToBytes();
  jest.spyOn(Skia.Data, 'fromURI').mockImplementation(async () => Skia.Data.fromBytes(encoded));
});

afterEach(() => jest.restoreAllMocks());

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => userEvent.press(button(name));
const findHeader = (name: string) => screen.findByRole('header', { name }, { timeout: 20_000 });

const openStart = () => renderRouter(APP_DIR, { initialUrl: '/photo' });

async function openMarking() {
  await openStart();
  await press('Choose a photo');
  await findHeader('Mark the nails');
}

async function openResult() {
  await openMarking();
  await press('Get my steps');
  await screen.findByText(/Fix any colour/, {}, { timeout: 20_000 });
}

async function storedSets(): Promise<SavedSet[]> {
  const raw = await AsyncStorage.getItem('coat-by-coat/sets');
  return raw === null ? [] : JSON.parse(raw).data;
}

/** Drags from the middle of a nail's outline, or of a handle of the selected nail. */
async function drag(target: DragTarget, nail: string, byX: number, byY: number) {
  const grabbed =
    target === 'move'
      ? button(`${nail} nail outline`)
      : screen.getByTestId(handleTestId(target), { includeHiddenElements: true });
  const { left, top, width, height } = StyleSheet.flatten(grabbed.props.style);
  const from = { x: left + width / 2, y: top + height / 2 };
  const to = { x: from.x + byX, y: from.y + byY };
  await act(async () =>
    fireGestureHandler(getByGestureTestId(DRAG_TEST_ID), [
      { state: State.BEGAN, ...from },
      { state: State.ACTIVE, ...from },
      to,
      { state: State.END, ...to },
    ]),
  );
}

const valueOf = (name: string): string =>
  screen.getByRole('adjustable', { name }).props.accessibilityValue.text;

describe('choosing a photo', () => {
  it('says that the photo stays here, with the tips one tap away', async () => {
    await openStart();
    expect(screen.getByText('Your photo stays on your phone.')).toBeOnTheScreen();
    await press('Photo tips and privacy');
    expect(screen).toHavePathname('/photo/tips');
    expect(screen.getByText(/straight on, in even light/)).toBeOnTheScreen();
    expect(screen.getByText(/Glitter, chrome/)).toBeOnTheScreen();
    expect(screen.getByText(/not sent anywhere/)).toBeOnTheScreen();
    expect(screen.getByText(/own practice/)).toBeOnTheScreen();
  });

  it('opens the picker without asking for a permission, then the next step', async () => {
    await openMarking();
    expect(ImagePicker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
    expect(ImageManipulator.manipulate).toHaveBeenCalledWith('ph://1', expect.anything());
    expect(screen).toHavePathname('/photo/mark');
  });

  it('takes a photo with the camera', async () => {
    await openStart();
    await press('Take a photo');
    await findHeader('Mark the nails');
    expect(ImageManipulator.manipulate).toHaveBeenCalledWith('file:///new.jpg', expect.anything());
  });

  it('stays quietly when the user changes their mind', async () => {
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue(pickerReturns(undefined));
    await openStart();
    await press('Choose a photo');
    expect(screen).toHavePathname('/photo');
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
  });

  it('leads to Settings when the camera is refused', async () => {
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockResolvedValue({ granted: false } as ImagePicker.CameraPermissionResponse);
    await openStart();
    await press('Take a photo');
    expect(await screen.findByRole('alert')).toHaveTextContent(/not allowed to use the camera/);
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
    await press('Open Settings');
    expect(openSettings).toHaveBeenCalled();
  });

  it.each([
    ['the camera', 'Take a photo', () => ImagePicker.launchCameraAsync, /camera did not open/],
    ['the library', 'Choose a photo', () => ImagePicker.launchImageLibraryAsync, /did not open/],
    ['the file', 'Choose a photo', () => saveAsync, /could not be read/],
  ])('says so when %s fails', async (_what, label, failing, message) => {
    jest.mocked(failing() as jest.Mock).mockRejectedValue(new Error('failed'));
    await openStart();
    await press(label);
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(button(label)).toBeEnabled();
  });
});

describe('marking the nails', () => {
  it('starts with four nails and selects one by tapping it', async () => {
    await openMarking();
    expect(screen.getAllByRole('button', { name: /nail outline$/ })).toHaveLength(4);
    expect(button('Index nail outline')).toBeSelected();
    await press('Ring nail outline');
    expect(button('Ring nail outline')).toBeSelected();
    expect(screen.getByRole('header', { name: 'Ring nail' })).toBeOnTheScreen();
  });

  it('resizes, turns and moves a nail by dragging', async () => {
    await openMarking();
    const [width, length, turn] = ['Width', 'Length', 'Turn'].map(valueOf);
    await drag('width', 'Index', 10, 0);
    expect(valueOf('Width')).not.toBe(width);
    await drag('length', 'Index', 0, 15);
    expect(valueOf('Length')).not.toBe(length);
    await drag('turn', 'Index', 20, 0);
    expect(valueOf('Turn')).not.toBe(turn);

    await drag('move', 'Middle', 0, 30);
    expect(button('Middle nail outline')).toBeSelected();
  });

  it('follows a nudge that ends as soon as it counts as a drag', async () => {
    await openMarking();
    const place = () => StyleSheet.flatten(button('Middle nail outline').props.style);
    const { left, top, width, height } = place();
    const from = { x: left + width / 2, y: top + height / 2 };
    const to = { x: from.x + 4, y: from.y };
    await act(async () =>
      fireGestureHandler(getByGestureTestId(DRAG_TEST_ID), [
        { state: State.BEGAN, ...from },
        { state: State.ACTIVE, ...to },
        { state: State.END, ...to },
      ]),
    );
    expect(place().left).toBeCloseTo(left + 4);
  });

  it('can do the same with buttons', async () => {
    await openMarking();
    const photoTop = () =>
      StyleSheet.flatten(screen.getByRole('image', { name: 'Your photo' }).props.style).top;
    await press('Zoom in on this nail');
    const top = photoTop();
    // The enlarged photo follows the nail, so it slides up when the nail moves down.
    await press('Move down');
    expect(photoTop()).toBeLessThan(top);
    for (const [control, name] of [
      ['Width', 'Width: wider'],
      ['Length', 'Length: longer'],
      ['Turn', 'Turn: right'],
    ] as const) {
      const before = valueOf(control);
      await userEvent.press(screen.getByLabelText(name));
      expect(valueOf(control)).not.toBe(before);
    }
  });

  it('turns a nail around when its tip is at the wrong end', async () => {
    await openMarking();
    const turned = valueOf('Turn');
    await press('Swap tip and cuticle');
    expect(valueOf('Turn')).toMatch(/^1\d\d° /);
    await press('Swap tip and cuticle');
    expect(valueOf('Turn')).toBe(turned);
  });

  it('swaps fingers instead of using one twice', async () => {
    await openMarking();
    await press('Ring');
    expect(button('Ring nail outline')).toBeSelected();
    expect(screen.getAllByRole('button', { name: /nail outline$/ })).toHaveLength(4);
    expect(button('Index nail outline')).not.toBeSelected();
  });

  it('adds a nail up to five and removes down to one', async () => {
    await openMarking();
    await press('Add a nail');
    expect(button('Thumb nail outline')).toBeSelected();
    expect(button('Add a nail')).toBeDisabled();
    for (let count = 5; count > 1; count--) await press('Remove this nail');
    expect(button('Remove this nail')).toBeDisabled();
  });

  it('enlarges the photo around the nail', async () => {
    await openMarking();
    const before = screen.getByRole('image', { name: 'Your photo' }).props.style;
    await press('Zoom in on this nail');
    expect(screen.getByRole('image', { name: 'Your photo' })).not.toHaveStyle(before);
    await press('Show the whole photo');
    expect(screen.getByRole('image', { name: 'Your photo' })).toHaveStyle(before);
  });

  it('keeps the outlines when the user goes back to the start', async () => {
    await openMarking();
    await press('Add a nail');
    await testRouter.back();
    expect(screen).toHavePathname('/photo');
    await press('Continue');
    expect(button('Thumb nail outline')).toBeSelected();
  });

  it.each(['/photo/mark', '/photo/check'])('asks for a photo at %s without one', async (path) => {
    await renderRouter(APP_DIR, { initialUrl: path });
    await press('Go to Create');
    expect(screen).toHavePathname('/photo');
  });
});

describe('finding the colours', () => {
  it('shows progress and can be cancelled without losing the outlines', async () => {
    let finishLoading = () => {};
    jest.mocked(Skia.Data.fromURI).mockReturnValue(
      new Promise((resolve) => {
        finishLoading = () => resolve(Skia.Data.fromBytes(new Uint8Array()));
      }),
    );
    await openMarking();
    await press('Add a nail');
    await press('Get my steps');
    expect(screen.getByRole('progressbar', { name: 'Finding the colours' })).toBeOnTheScreen();
    await press('Cancel');
    expect(screen).toHavePathname('/photo/mark');
    await act(async () => finishLoading());
    expect(button('Thumb nail outline')).toBeSelected();
  });

  it('explains an outline outside the photo and leads back to it', async () => {
    await openMarking();
    await drag('move', 'Index', -400, 0);
    await press('Get my steps');
    expect(await screen.findByRole('alert')).toHaveTextContent(/partly outside the photo/);
    await press('Change the outlines');
    expect(screen).toHavePathname('/photo/mark');
  });

  it('offers another photo when this one cannot be read', async () => {
    jest.mocked(Skia.Data.fromURI).mockRejectedValue(new Error('gone'));
    await openMarking();
    await press('Get my steps');
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not be read/);
    await press('Choose another photo');
    expect(screen).toHavePathname('/photo');
  });
});

describe('a photo redrawn by an artist', () => {
  const drawn = async ({ frames }: Parameters<PhotoArtist['redraw']>[0]) => ({
    colors: [
      { name: 'cream', hex: '#E6E0D2' },
      { name: 'twig brown', hex: '#7A5C3A' },
    ],
    nails: frames.map(({ finger }) => ({
      finger,
      base: 'cream',
      shapes: [
        {
          kind: 'line',
          color: 'twig brown',
          width: 0.3,
          points: [
            [2, 3],
            [5, 6],
          ],
        },
      ],
    })),
  });

  const withoutShapes = (answer: Awaited<ReturnType<typeof drawn>>) => ({
    ...answer,
    nails: answer.nails.map((nail) => ({ ...nail, shapes: [] })),
  });

  const findsNothing: PhotoArtist['findNails'] = async () => undefined;
  const findsThumb: PhotoArtist['findNails'] = async () => ({
    shape: 'coffin',
    nails: [
      {
        finger: 'thumb',
        tip: { x: 0.2, y: 0.4 },
        cuticle: { x: 0.2, y: 0.6 },
        left: { x: 0.14, y: 0.5 },
        right: { x: 0.26, y: 0.5 },
      },
    ],
  });
  const outlines = () => screen.getAllByRole('button', { name: /nail outline$/ });

  const photoUse = { summary: 'The photo is sent to someone.', detail: 'They keep it a month.' };

  async function openWith(redraw: PhotoArtist['redraw'], findNails = findsNothing) {
    const artist = { redraw, findNails, photoUse };
    await renderRouter(APP_DIR, {
      initialUrl: '/photo',
      wrapper: ({ children }) => (
        <PhotoArtistProvider value={artist}>{children}</PhotoArtistProvider>
      ),
    });
  }

  async function analyse() {
    await press('Choose a photo');
    await findHeader('Mark the nails');
    await press('Get my steps');
    await screen.findByText(/Fix any colour/, {}, { timeout: 20_000 });
  }

  it('says where the photo goes instead of promising that it stays', async () => {
    await openWith(drawn);
    expect(screen.getByText('The photo is sent to someone.')).toBeOnTheScreen();
    expect(screen.queryByText(/stays on your phone/)).not.toBeOnTheScreen();
    await press('Photo tips and privacy');
    expect(screen.getByText('They keep it a month.')).toBeOnTheScreen();
  });

  it('starts with an outline on each nail that the artist finds', async () => {
    await openWith(drawn, findsThumb);
    await press('Choose a photo');
    expect(await screen.findByText('Nails found')).toBeOnTheScreen();
    expect(outlines()).toHaveLength(1);
    expect(button('Thumb nail outline')).toBeSelected();
    expect(button('Coffin')).toBeSelected();
  });

  it('keeps the exact controls away until an outline that was found needs fixing', async () => {
    await openWith(drawn, findsThumb);
    await press('Choose a photo');
    await screen.findByText('Nails found');
    expect(screen.queryByRole('button', { name: 'Remove this nail' })).not.toBeOnTheScreen();
    await press('Fix the outlines');
    expect(button('Remove this nail')).toBeOnTheScreen();
    expect(button('Add a nail')).toBeOnTheScreen();
  });

  it('lets the user place the outlines instead of waiting', async () => {
    let asked: AbortSignal | undefined;
    await openWith(drawn, (_photo, signal) => {
      asked = signal;
      return new Promise(() => {});
    });
    await press('Choose a photo');
    expect(await screen.findByRole('progressbar', { name: 'Finding the nails' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /nail outline$/ })).not.toBeOnTheScreen();
    await press('Mark them myself');
    expect(asked?.aborted).toBe(true);
    expect(outlines()).toHaveLength(4);
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
  });

  it('says so when the nails cannot be found, and can try again', async () => {
    const findNails = jest.fn(findsThumb).mockRejectedValueOnce(new Error('offline'));
    await openWith(drawn, findNails);
    await press('Choose a photo');
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not find the nails/);
    expect(outlines()).toHaveLength(4);
    await press('Find the nails again');
    expect(await screen.findByText('Nails found')).toBeOnTheScreen();
    expect(outlines()).toHaveLength(1);
  });

  it('can be checked, saved and painted like any other', async () => {
    await openWith(drawn);
    await analyse();
    expect(button(/^Twig brown, .* of the design$/)).toBeOnTheScreen();
    expect(screen.queryByText('Detail')).not.toBeOnTheScreen();
    expect(screen.queryByText(/could not redraw/)).not.toBeOnTheScreen();

    await press('Save and start painting');
    const [set] = await storedSets();
    expect(validateGuide(set!.guide)).toEqual([]);
    expect(set!.guide.nails[0]?.layers.map(({ mark }) => mark.kind)).toEqual(['fill', 'stroke']);
  });

  it('shows each nail as soon as it is drawn', async () => {
    let finish = () => {};
    await openWith(async (request) => {
      const answer = await drawn(request);
      request.onProgress?.({ ...answer, nails: answer.nails.slice(0, 1) });
      await new Promise<void>((resolve) => (finish = resolve));
      return answer;
    });
    await press('Choose a photo');
    await findHeader('Mark the nails');
    await press('Get my steps');
    expect(await screen.findByText('1 of 4 nails are ready.')).toBeOnTheScreen();
    expect(screen.getAllByLabelText(/nail as drawn$/)).toHaveLength(1);
    expect(screen.getAllByLabelText(/nail not drawn yet$/)).toHaveLength(3);
    await act(async () => finish());
    expect(await screen.findByText(/Fix any colour/)).toBeOnTheScreen();
  });

  it('says so when the phone had to do it, and can ask again', async () => {
    const redraw = jest.fn(drawn).mockRejectedValueOnce(new Error('offline'));
    await openWith(redraw);
    await analyse();
    expect(screen.getByText(/your phone did/)).toBeOnTheScreen();
    await press('Ask the AI again');
    expect(await screen.findByRole('button', { name: /^Twig brown, / })).toBeOnTheScreen();
    expect(screen.queryByText(/could not redraw/)).not.toBeOnTheScreen();
  });

  /** The easier version is the same nails without the twig. */
  const drawnAtBothLevels: PhotoArtist['redraw'] = async (request) => {
    const answer = await drawn(request);
    return request.level === 'easier' ? withoutShapes(answer) : answer;
  };

  it('draws an easier version when asked, and switches back without asking again', async () => {
    const redraw = jest.fn(drawnAtBothLevels);
    await openWith(redraw);
    await analyse();
    expect(button('Like the photo')).toBeSelected();
    await press('Easier to paint');
    expect(await screen.findByText(/simpler shapes/)).toBeOnTheScreen();
    expect(button('Easier to paint')).toBeSelected();
    expect(screen.queryByRole('button', { name: /^Twig brown, / })).not.toBeOnTheScreen();

    await press('Like the photo');
    expect(button(/^Twig brown, /)).toBeOnTheScreen();
    await press('Easier to paint');
    expect(redraw.mock.calls.map(([{ level }]) => level)).toEqual(['faithful', 'easier']);

    await press('Save and start painting');
    const [set] = await storedSets();
    expect(set!.guide.nails[0]?.layers).toHaveLength(1);
  });

  it('keeps the first drawing when there is no easier version', async () => {
    const redraw = jest.fn(drawn);
    await openWith(redraw);
    await analyse();
    redraw.mockRejectedValueOnce(new Error('offline'));
    await press('Easier to paint');
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not draw an easier version/);
    await press('Back to the first drawing');
    expect(button(/^Twig brown, /)).toBeOnTheScreen();
    expect(redraw).toHaveBeenCalledTimes(2);
  });

  it('goes back to the first drawing when the user stops waiting', async () => {
    const redraw = jest.fn(drawn);
    await openWith(redraw);
    await analyse();
    redraw.mockReturnValueOnce(new Promise(() => {}));
    await press('Easier to paint');
    await press('Cancel');
    expect(button(/^Twig brown, /)).toBeOnTheScreen();
    expect(button('Like the photo')).toBeSelected();
  });
});

describe('checking the result', () => {
  const colours = () => screen.getAllByRole('button', { name: /of the design$/ });

  it('shows each nail in the photo and as drawn, and says it is no perfect copy', async () => {
    await openResult();
    expect(screen.getAllByRole('image', { name: /nail in the photo$/ })).toHaveLength(4);
    expect(screen.getAllByRole('image', { name: /nail as drawn$/ })).toHaveLength(4);
    expect(screen.getByText(/Not a perfect copy/)).toBeOnTheScreen();
    expect(colours().length).toBeGreaterThanOrEqual(3);
  });

  it('removes and merges colours, and undoes both', async () => {
    await openResult();
    const before = colours().length;
    await userEvent.press(colours()[0]!);
    await press('Remove this colour');
    expect(colours()).toHaveLength(before - 1);

    await userEvent.press(colours()[0]!);
    const target = screen.getByText('Merge it into');
    expect(target).toBeOnTheScreen();
    const name = String(colours()[1]!.props.accessibilityLabel).split(',')[0]!;
    await press(name);
    expect(colours()).toHaveLength(before - 2);

    await press('Undo the last colour change');
    await press('Undo the last colour change');
    expect(colours()).toHaveLength(before);
    expect(screen.queryByRole('button', { name: /^Undo/ })).not.toBeOnTheScreen();
  });

  it('keeps colour changes while the user looks at the outlines again', async () => {
    await openResult();
    const before = colours().length;
    await userEvent.press(colours()[0]!);
    await press('Remove this colour');
    await testRouter.back();
    await press('Get my steps');
    expect(colours()).toHaveLength(before - 1);
  });

  it('saves one named set on a double tap and opens it', async () => {
    await openResult();
    const name = screen.getByLabelText('Name of the set');
    await userEvent.clear(name);
    await userEvent.type(name, 'Colour bands');

    const save = button('Save and start painting');
    // Both taps land before the screen has had a chance to change, which `userEvent` cannot do.
    await act(async () => {
      save.props.onClick({ stopPropagation: jest.fn() });
      save.props.onClick({ stopPropagation: jest.fn() });
    });
    await findHeader('Paint the base colours');
    const sets = await storedSets();
    expect(sets).toHaveLength(1);
    expect(screen).toHavePathname(`/paint/${sets[0]?.id}`);
    expect(sets[0]?.guide).toMatchObject({ title: 'Colour bands', source: 'photo' });
    expect(validateGuide(sets[0]!.guide)).toEqual([]);

    await testRouter.back();
    expect(screen).toHavePathname('/photo');
    expect(screen.queryByRole('button', { name: 'Continue' })).not.toBeOnTheScreen();
  });
});
