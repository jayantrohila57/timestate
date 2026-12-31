import { defineConfig } from "drizzle-kit";

const connectionString = process.env["DIRECT_DATABASE_URL"] ?? process.env["DATABASE_URL"];
if (!connectionString) {
  throw new Error("DATABASE_URL is required for Drizzle Kit");
}

export default defineConfig({
  dialect: "postgresql",
  schema: [
    "./src/db.ai-credentials.schema.ts",
    "./src/db.ai.schema.ts",
    "./src/db.app-meta.schema.ts",
    "./src/db.audit.schema.ts",
    "./src/db.auth.schema.ts",
    "./src/db.oauth.schema.ts",
    "./src/db.bank.schema.ts",
    "./src/db.queue-probe.schema.ts",
    "./src/db.private-files.schema.ts",
    "./src/db.file-taxonomy.schema.ts",
    "./src/db.finance-catalog.schema.ts",
    "./src/db.upload.schema.ts",
    "./src/db.import-workflow.schema.ts",
    "./src/db.rag.schema.ts",
  ],
  out: "./drizzle",
  dbCredentials: {
    url: connectionString,
  },
});
