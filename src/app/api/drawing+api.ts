import { chooseArtist, handleDrawingRequest } from '@/drawing-service/server';

export function POST(request: Request): Promise<Response> {
  const artist = chooseArtist({
    artist: process.env.EXPO_PUBLIC_AI_DRAWING,
    geminiKey: process.env.GEMINI_API_KEY,
    geminiModel: process.env.GEMINI_MODEL,
    claudeModel: process.env.CLAUDE_MODEL,
  });
  return handleDrawingRequest(request, artist);
}
