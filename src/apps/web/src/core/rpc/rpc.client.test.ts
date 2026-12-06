import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { RouterClient } from "@orpc/server";
import { describe, expect, it } from "vitest";
import type { AppRouter } from "@/core/rpc/router";

describe("RPC client wiring", () => {
  it("constructs a typed browser client", () => {
    const client: RouterClient<AppRouter> = createORPCClient(
      new RPCLink({
        origin: "http://127.0.0.1:4001",
        url: "/api/rpc",
      }),
    );
    expect(client.health.db.ok).toBeTypeOf("function");
  });
});
