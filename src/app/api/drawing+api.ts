import { createGeminiArtist, handleDrawingRequest } from '@/drawing-service/server';

export function POST(request: Request): Promise<Response> {
  const artist = createGeminiArtist({
    apiKey: process.env.GEMINI_API_KEY,
    model: process.env.GEMINI_MODEL,
  });
  return handleDrawingRequest(request, artist);
}
