import type { Question } from './Artist';
import { pixelPositions } from './positions';

/** The model that both ways to ask Claude use unless the settings name another. */
export const DEFAULT_CLAUDE_MODEL = 'claude-opus-5-6';

const toBlocks = ({ name, picture }: Question['pictures'][number]) => [
  { type: 'text' as const, text: pixelPositions.label(name, picture) },
  {
    type: 'image' as const,
    source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data: picture.image },
  },
];

/** The message for Claude: each picture under its label, then what to do. */
export const claudeContent = ({ pictures, task }: Question) => [
  ...pictures.flatMap(toBlocks),
  { type: 'text' as const, text: task },
];
