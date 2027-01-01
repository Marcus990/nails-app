import { artistNamed, type ArtistName } from '..';
import { ArtistError } from './ArtistError';
import { createClaudeArtist } from './claudeArtist';
import type { DrawNails } from './DrawNails';
import { drawSeparately } from './drawSeparately';
import { createGeminiArtist } from './geminiArtist';

type Settings = {
  /** An `ArtistName`. */
  artist?: string | undefined;
  geminiKey?: string | undefined;
  geminiModel?: string | undefined;
  claudeModel?: string | undefined;
};

const artists: Record<ArtistName, (settings: Settings) => DrawNails> = {
  gemini: ({ geminiKey, geminiModel }) =>
    createGeminiArtist({ apiKey: geminiKey, model: geminiModel }),
  claude: ({ claudeModel }) => createClaudeArtist({ model: claudeModel }),
};

/** The artist that the settings ask for. */
export function chooseArtist(settings: Settings): DrawNails {
  const name = artistNamed(settings.artist);
  if (name) return drawSeparately(artists[name](settings));
  return async () => {
    throw new ArtistError('not-configured', 'EXPO_PUBLIC_AI_DRAWING names no artist');
  };
}
