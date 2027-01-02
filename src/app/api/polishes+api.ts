import { configuredArtist, handlePolishesRequest } from '@/drawing-service/server';

export const POST = (request: Request): Promise<Response> =>
  handlePolishesRequest(request, configuredArtist());
