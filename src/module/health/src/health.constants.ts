export const HEALTH_COMPONENTS = {
  db: "db",
  storage: "storage",
  ai: "ai",
} as const;

export type HealthComponentId = (typeof HEALTH_COMPONENTS)[keyof typeof HEALTH_COMPONENTS];

export const HEALTH_PROCEDURES = {
  db: {
    ok: "health.db.ok",
    summary: "health.db.summary",
  },
  storage: {
    ok: "health.storage.ok",
    summary: "health.storage.summary",
  },
  ai: {
    ok: "health.ai.ok",
    summary: "health.ai.summary",
  },
  session: {
    whoami: "health.session.whoami",
  },
} as const;
