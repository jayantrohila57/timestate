import { handleRpcRequest, RPC_PREFIX } from "@/core/rpc/handler";

export { RPC_PREFIX };

export const runtime = "nodejs";

const handler = handleRpcRequest;

export const HEAD = handler;
export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
