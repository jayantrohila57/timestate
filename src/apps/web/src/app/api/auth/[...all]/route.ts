import { toNextJsHandler } from "better-auth/next-js";
import { getDeps } from "@/core/runtime/deps";

type AuthRouteHandler = ReturnType<typeof toNextJsHandler>;

let authRouteHandler: AuthRouteHandler | undefined;

function getAuthRouteHandler(): AuthRouteHandler {
  authRouteHandler ??= toNextJsHandler(getDeps().auth);
  return authRouteHandler;
}

export async function GET(request: Request): Promise<Response> {
  return getAuthRouteHandler().GET(request);
}

export async function POST(request: Request): Promise<Response> {
  return getAuthRouteHandler().POST(request);
}

export async function PATCH(request: Request): Promise<Response> {
  return getAuthRouteHandler().PATCH(request);
}

export async function PUT(request: Request): Promise<Response> {
  return getAuthRouteHandler().PUT(request);
}

export async function DELETE(request: Request): Promise<Response> {
  return getAuthRouteHandler().DELETE(request);
}
