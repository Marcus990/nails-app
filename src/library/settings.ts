import { type NailSizes, type PolishSystem, type Settings } from '@/domain/types';
import { isPlausiblePointsPerMm, nailSizePresets, validateNailSizes } from '@/measure';

import type { DocumentDefinition } from './storage/readDocument';
import {
  isNumber,
  isRecord,
  membersOf,
  oneOf,
  optional,
  shapeOf,
  type Guard,
  type Shape,
} from './validation/guards';

export const DEFAULT_SETTINGS: Settings = {
  polishSystem: 'gel',
  nailSizes: { ...nailSizePresets.M },
};

const hasNailSizesShape = shapeOf<NailSizes>({
  thumb: isNumber,
  index: isNumber,
  middle: isNumber,
  ring: isNumber,
  pinky: isNumber,
});

const isNailSizes: Guard<NailSizes> = (value): value is NailSizes =>
  hasNailSizesShape(value) && Object.keys(validateNailSizes(value)).length === 0;

const isPointsPerMm: Guard<number> = (value): value is number =>
  isNumber(value) && isPlausiblePointsPerMm(value);

const settingGuards: Shape<Settings> = {
  polishSystem: oneOf(membersOf<PolishSystem>({ gel: true, regular: true })),
  nailSizes: isNailSizes,
  pointsPerMm: optional(isPointsPerMm),
};

const isSettings = shapeOf<Settings>(settingGuards);

/** Applies changes. Throws when a value is invalid, as it could not be read back. */
export function changeSettings(settings: Settings, changes: Partial<Settings>): Settings {
  const changed = { ...settings, ...changes };
  if (!isSettings(changed)) throw new Error('Cannot save invalid settings');
  return changed;
}

export const settingsDocument: DocumentDefinition<Settings> = {
  key: 'coat-by-coat/settings',
  version: 1,
  initial: DEFAULT_SETTINGS,
  migrations: {},
  /** Replaces each damaged setting with its default and keeps the others. */
  parse(data) {
    if (!isRecord(data)) return undefined;
    const { polishSystem, nailSizes, pointsPerMm } = data;
    const settings: Settings = {
      polishSystem: settingGuards.polishSystem(polishSystem)
        ? polishSystem
        : DEFAULT_SETTINGS.polishSystem,
      nailSizes: settingGuards.nailSizes(nailSizes) ? nailSizes : DEFAULT_SETTINGS.nailSizes,
      pointsPerMm: settingGuards.pointsPerMm(pointsPerMm) ? pointsPerMm : undefined,
    };
    return { data: settings, complete: isSettings(data) };
  },
};
