import type { Result } from "@timestate/packages-errors";
import type { RpcObjectStorage } from "@timestate/packages-rpc";

import { ERROR_CODES, fail, ok } from "@timestate/packages-errors";

export const storageRepository = {
  async ping(storage: RpcObjectStorage): Promise<Result<void>> {
    try {
      await storage.ping();
      return ok(undefined);
    } catch {
      return fail({
        code: ERROR_CODES.STORAGE_PING_FAILED,
        message: "Object storage is unavailable",
      });
    }
  },
};
