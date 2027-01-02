import { configuredArtist, handleCheckingRequest } from '@/drawing-service/server';

export const POST = (request: Request): Promise<Response> =>
  handleCheckingRequest(request, configuredArtist());
