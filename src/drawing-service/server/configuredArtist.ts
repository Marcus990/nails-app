import type { Artist } from './Artist';
import { chooseArtist } from './artists';

/** The artist that the settings in `.env.local` ask for. */
export const configuredArtist = (): Artist =>
  chooseArtist({
    artist: process.env.EXPO_PUBLIC_AI_DRAWING,
    geminiKey: process.env.GEMINI_API_KEY,
    geminiModel: process.env.GEMINI_MODEL,
    claudeModel: process.env.CLAUDE_MODEL,
    claudeCodeCommand: process.env.CLAUDE_CODE_COMMAND,
  });
