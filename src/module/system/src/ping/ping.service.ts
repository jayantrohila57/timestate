import type { PingOutput } from "./ping.schema.js";

export const pingService = {
  pong(): PingOutput {
    return { pong: true };
  },
};
