import { defineConfig } from "drizzle-kit";

const databaseUrl = [
  process.env.DATABASE_MIGRATION_URL,
  process.env.DATABASE_URL_UNPOOLED,
  process.env.DATABASE_URL,
]
  .map(value => value?.trim())
  .find(Boolean);

export default defineConfig({
  dialect: "postgresql",
  schema: "./drizzle/schema.ts",
  // The root drizzle/*.sql and drizzle/meta directory are legacy MySQL/TiDB
  // artifacts. Keep any future PostgreSQL Drizzle Kit output isolated here.
  out: "./drizzle/migrations",
  dbCredentials: {
    url: databaseUrl ?? "",
  },
});
