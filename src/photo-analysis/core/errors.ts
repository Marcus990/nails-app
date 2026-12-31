const MESSAGES = {
  'no-frames': 'Mark at least one nail in the photo.',
  'too-many-frames': 'Mark up to five nails, one for each finger.',
  'repeated-finger': 'Two nails are set to the same finger. Choose a different finger for one.',
  'invalid-frame': 'One of the nail outlines has no usable size. Reset it and try again.',
  'frame-outside-image': 'One of the nail outlines is outside the photo. Move it onto the nail.',
  'invalid-image': 'This photo could not be read. Try another one.',
  'unknown-color': 'That colour is no longer part of this design.',
  'last-color': 'A design needs at least one colour.',
} as const;

export type PhotoAnalysisErrorCode = keyof typeof MESSAGES;

/** A problem the user can fix. `message` is safe to show as it is. */
export class PhotoAnalysisError extends Error {
  readonly code: PhotoAnalysisErrorCode;

  constructor(code: PhotoAnalysisErrorCode, options?: { cause?: unknown }) {
    super(MESSAGES[code], options);
    this.name = 'PhotoAnalysisError';
    this.code = code;
  }
}
