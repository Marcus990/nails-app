import { configuredArtist, handleDrawingRequest } from '@/drawing-service/server';

export const POST = (request: Request): Promise<Response> =>
  handleDrawingRequest(request, configuredArtist());
