import { rpcBase } from "@timestate/packages-rpc";

import { aiRouter } from "./ai/ai.router.js";
import { dbRouter } from "./db/db.router.js";
import { sessionRouter } from "./session/session.router.js";
import { storageRouter } from "./storage/storage.router.js";

export const healthRouter = rpcBase.router({
  db: dbRouter,
  storage: storageRouter,
  ai: aiRouter,
  session: sessionRouter,
});
