import type { PingData } from "./ping.schema.js";

export const pingService = {
  ping(): PingData {
    return { pong: true };
  },
};
