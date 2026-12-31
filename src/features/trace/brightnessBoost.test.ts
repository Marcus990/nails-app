import { createBrightnessBoost } from './brightnessBoost';

const USER_BRIGHTNESS = 0.4;

function setUp() {
  let brightness = USER_BRIGHTNESS;
  const read = jest.fn(async () => brightness);
  const write = jest.fn(async (value: number) => {
    brightness = value;
  });
  return {
    read,
    write,
    boost: createBrightnessBoost({ read, write }),
    brightness: () => brightness,
    setByUser: (value: number) => {
      brightness = value;
    },
  };
}

describe('createBrightnessBoost', () => {
  it('raises the brightness and puts it back', async () => {
    const { boost, brightness } = setUp();
    await expect(boost.raise()).resolves.toBe(true);
    expect(brightness()).toBe(1);
    await boost.restore();
    expect(brightness()).toBe(USER_BRIGHTNESS);
  });

  it('puts it back when restored before it finished raising', async () => {
    const { boost, brightness } = setUp();
    void boost.raise();
    void boost.restore();
    void boost.raise();
    await boost.restore();
    expect(brightness()).toBe(USER_BRIGHTNESS);
  });

  it('remembers the original when raised twice', async () => {
    const { boost, brightness } = setUp();
    await boost.raise();
    await boost.raise();
    await boost.restore();
    expect(brightness()).toBe(USER_BRIGHTNESS);
  });

  it('respects a change the user made in between', async () => {
    const { boost, brightness, setByUser } = setUp();
    await boost.raise();
    await boost.restore();
    setByUser(0.7);
    await boost.raise();
    await boost.restore();
    expect(brightness()).toBe(0.7);
  });

  it('changes nothing when restored without being raised', async () => {
    const { boost, write } = setUp();
    await boost.restore();
    expect(write).not.toHaveBeenCalled();
  });

  it('reports a refusal and leaves the brightness alone', async () => {
    const { boost, read, write } = setUp();
    read.mockRejectedValueOnce(new Error('Not allowed'));
    await expect(boost.raise()).resolves.toBe(false);
    await boost.restore();
    expect(write).not.toHaveBeenCalled();
  });

  it('tries a failed restore again', async () => {
    const { boost, write, brightness } = setUp();
    await boost.raise();
    write.mockRejectedValueOnce(new Error('Busy'));
    await boost.restore();
    expect(brightness()).toBe(1);
    await boost.raise();
    await boost.restore();
    expect(brightness()).toBe(USER_BRIGHTNESS);
  });
});
