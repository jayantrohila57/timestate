import { getAuthRouteHandler } from "@/core/auth/handler";

export const runtime = "nodejs";

const bind =
  (method: keyof ReturnType<typeof getAuthRouteHandler>) =>
  (request: Request): Promise<Response> =>
    getAuthRouteHandler()[method](request);

export const GET = bind("GET");
export const POST = bind("POST");
export const PATCH = bind("PATCH");
export const PUT = bind("PUT");
export const DELETE = bind("DELETE");
