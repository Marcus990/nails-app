import { artistNamed, type ArtistName } from '..';
import type { Artist } from './Artist';
import { ArtistError } from './ArtistError';
import { createClaudeArtist } from './claudeArtist';
import { createClaudeCodeArtist } from './claudeCodeArtist';
import { createGeminiArtist } from './geminiArtist';
import { pixelPositions } from './positions';

type Settings = {
  /** An `ArtistName`. */
  artist?: string | undefined;
  geminiKey?: string | undefined;
  geminiModel?: string | undefined;
  claudeModel?: string | undefined;
  claudeCodeCommand?: string | undefined;
};

const artists: Record<ArtistName, (settings: Settings) => Artist> = {
  gemini: ({ geminiKey, geminiModel }) =>
    createGeminiArtist({ apiKey: geminiKey, model: geminiModel }),
  claude: ({ claudeModel }) => createClaudeArtist({ model: claudeModel }),
  'claude-code': ({ claudeModel, claudeCodeCommand }) =>
    createClaudeCodeArtist({ model: claudeModel, command: claudeCodeCommand }),
};

/** The artist that the settings ask for. */
export function chooseArtist(settings: Settings): Artist {
  const name = artistNamed(settings.artist);
  if (name) return artists[name](settings);
  return {
    positions: pixelPositions,
    ask: async () => {
      throw new ArtistError('not-configured', 'EXPO_PUBLIC_AI_DRAWING names no artist');
    },
  };
}
