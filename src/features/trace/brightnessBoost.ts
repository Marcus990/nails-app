export type ScreenBrightness = {
  /** From 0 to 1. */
  read: () => Promise<number>;
  write: (brightness: number) => Promise<void>;
};

export type BrightnessBoost = {
  /** Resolves to false when the phone does not allow it. */
  raise: () => Promise<boolean>;
  /** Puts back the brightness from before `raise`. */
  restore: () => Promise<void>;
};

const FULL_BRIGHTNESS = 1;

/**
 * Raises the brightness for a while. Calls run one after another, so a quick raise and restore can
 * never leave the screen bright or mistake the raised brightness for the user's own.
 */
export function createBrightnessBoost({ read, write }: ScreenBrightness): BrightnessBoost {
  let original: number | undefined;
  let lastTask: Promise<unknown> = Promise.resolve();

  /** Resolves to whether the task succeeded. */
  function enqueue(task: () => Promise<void>): Promise<boolean> {
    const result = lastTask.then(task).then(
      () => true,
      () => false,
    );
    lastTask = result;
    return result;
  }

  return {
    raise: () =>
      enqueue(async () => {
        original ??= await read();
        await write(FULL_BRIGHTNESS);
      }),
    async restore() {
      await enqueue(async () => {
        if (original === undefined) return;
        await write(original);
        // Reached only when the write succeeds, so a failed restore is tried again next time.
        original = undefined;
      });
    },
  };
}
