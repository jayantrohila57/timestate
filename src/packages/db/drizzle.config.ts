import { defineConfig } from "drizzle-kit";

const connectionString = process.env["DATABASE_URL"];
if (!connectionString) {
  throw new Error("DATABASE_URL is required for Drizzle Kit");
}

export default defineConfig({
  dialect: "postgresql",
  schema: ["./src/db.schema.ts", "./src/db.auth.schema.ts"],
  out: "./drizzle",
  dbCredentials: {
    url: connectionString,
  },
});
