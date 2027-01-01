import { configuredArtist, handleFindingRequest } from '@/drawing-service/server';

export const POST = (request: Request): Promise<Response> =>
  handleFindingRequest(request, configuredArtist());
