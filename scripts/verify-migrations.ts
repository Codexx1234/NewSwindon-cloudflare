process.env.NODE_ENV = "production";

const { closeDatabase, getDb, runMigrations } = await import("../server/db");
const { seedComplete } = await import("../server/seed-complete");
const { sql } = await import("drizzle-orm");

async function hardenUserIntegrity() {
  const db = getDb();

  // The application normalizes login emails. Normalize historical rows before
  // enforcing uniqueness so casing/whitespace cannot create duplicate accounts.
  await db.execute(sql`
    UPDATE users
    SET email = LOWER(BTRIM(email))
    WHERE email IS NOT NULL
      AND email <> LOWER(BTRIM(email))
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique_idx
    ON users(email)
    WHERE email IS NOT NULL
  `);

  // Preserve historical audit/editor records when an administrator account is
  // removed. Older databases were created with the default NO ACTION behavior.
  await db.execute(
    sql.raw(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'audit_logs_userId_fkey'
          AND conrelid = 'audit_logs'::regclass
      ) THEN
        ALTER TABLE audit_logs DROP CONSTRAINT "audit_logs_userId_fkey";
      END IF;
      ALTER TABLE audit_logs
        ADD CONSTRAINT "audit_logs_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES users(id) ON DELETE SET NULL;
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END $$;
  `)
  );

  await db.execute(
    sql.raw(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'pages_content_updatedBy_fkey'
          AND conrelid = 'pages_content'::regclass
      ) THEN
        ALTER TABLE pages_content DROP CONSTRAINT "pages_content_updatedBy_fkey";
      END IF;
      ALTER TABLE pages_content
        ADD CONSTRAINT "pages_content_updatedBy_fkey"
        FOREIGN KEY ("updatedBy") REFERENCES users(id) ON DELETE SET NULL;
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END $$;
  `)
  );

  await db.execute(
    sql.raw(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'pages_content_versions_changedBy_fkey'
          AND conrelid = 'pages_content_versions'::regclass
      ) THEN
        ALTER TABLE pages_content_versions DROP CONSTRAINT "pages_content_versions_changedBy_fkey";
      END IF;
      ALTER TABLE pages_content_versions
        ADD CONSTRAINT "pages_content_versions_changedBy_fkey"
        FOREIGN KEY ("changedBy") REFERENCES users(id) ON DELETE SET NULL;
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END $$;
  `)
  );
}

try {
  await runMigrations();
  await hardenUserIntegrity();
  await seedComplete();
  console.log(
    "PostgreSQL migrations and production seed completed successfully"
  );
} catch (error) {
  console.error("PostgreSQL production database preparation failed", error);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
