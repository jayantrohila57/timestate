import type { Plugin } from "vite";
import { handleBankFixtureRequest } from "./bank-fixture-handler.js";
import { BANK_FIXTURE_PATH } from "./bank-fixture-path.js";

export function bankFixtureVitePlugin(): Plugin {
  return {
    name: "timestate-bank-fixture",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split("?")[0];
        if (url !== BANK_FIXTURE_PATH) {
          next();
          return;
        }
        try {
          await handleBankFixtureRequest(req, res);
        } catch {
          res.statusCode = 500;
          res.setHeader("content-type", "application/json; charset=utf-8");
          res.end(
            JSON.stringify({
              status: "error",
              message: "Fixture handler failed.",
              data: null,
              error: { code: "UNEXPECTED" },
            }),
          );
        }
      });
    },
  };
}
