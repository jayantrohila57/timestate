import { createServer, type RequestListener } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { handleBankFixtureRequest } from "@/fixture/bank-fixture-handler";
import { resetFixtureBanks } from "@/fixture/bank-fixture-store";

const listener: RequestListener = (req, res) => {
  void handleBankFixtureRequest(req, res);
};

function headers(actor: { id: string; roles: string[] } | null): Record<string, string> {
  if (!actor) {
    return { accept: "application/json" };
  }
  return {
    accept: "application/json",
    "x-fixture-user-id": actor.id,
    "x-fixture-user-roles": actor.roles.join(","),
  };
}

async function withServer(run: (base: string) => Promise<void>) {
  const server = createServer(listener);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const port = (server.address() as AddressInfo).port;
  try {
    await run(`http://127.0.0.1:${port}/api/_fixture/banks`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

describe("bank fixture handler", () => {
  beforeEach(() => {
    resetFixtureBanks();
  });

  afterEach(() => {
    resetFixtureBanks();
  });

  it("denies anonymous list", async () => {
    await withServer(async (url) => {
      const response = await fetch(url, { headers: headers(null) });
      const body = (await response.json()) as { status: string; error: { code: string } };
      expect(body.status).toBe("failed");
      expect(body.error.code).toBe("UNAUTHORIZED");
    });
  });

  it("creates as admin and lists scoped for viewer", async () => {
    const admin = { id: "fixture-admin", roles: ["admin"] };
    const viewer = { id: "fixture-viewer", roles: ["viewer"] };

    await withServer(async (url) => {
      const createRes = await fetch(url, {
        method: "POST",
        headers: { ...headers(admin), "content-type": "application/json" },
        body: JSON.stringify({ name: "Test Bank" }),
      });
      const created = (await createRes.json()) as { status: string; data: { name: string } };
      expect(created.status).toBe("success");
      expect(created.data.name).toBe("Test Bank");

      const adminList = await fetch(url, { headers: headers(admin) });
      const adminBody = (await adminList.json()) as { data: { items: unknown[] } };
      expect(adminBody.data.items.length).toBeGreaterThanOrEqual(1);

      const viewerList = await fetch(url, { headers: headers(viewer) });
      const viewerBody = (await viewerList.json()) as { data: { items: unknown[] } };
      expect(viewerBody.data.items).toHaveLength(0);
    });
  });

  it("forbids create for viewer", async () => {
    await withServer(async (url) => {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          ...headers({ id: "fixture-viewer", roles: ["viewer"] }),
          "content-type": "application/json",
        },
        body: JSON.stringify({ name: "Nope" }),
      });
      const body = (await response.json()) as { error: { code: string } };
      expect(body.error.code).toBe("FORBIDDEN");
    });
  });
});
