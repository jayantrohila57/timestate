import type { PingInput, PingOutput } from "./ping.schema.js";
import { pingService } from "./ping.service.js";

export const pingController = {
  pong(_input: PingInput): PingOutput {
    return pingService.pong();
  },
};
