import "dotenv/config";
import { closeDatabase, upsertEditorCredential } from "../server/db";
import { hashEditorCode } from "../server/_core/editorCrypto";

const code = process.env.EDITOR_ACCESS_CODE?.trim();

if (!code || code.length < 8) {
  console.error(
    "EDITOR_ACCESS_CODE must be provided (at least 8 characters) to update the editor hash."
  );
  process.exit(1);
}

try {
  const { codeHash, algorithm } = await hashEditorCode(code);
  await upsertEditorCredential(codeHash, algorithm, "primary");
  console.log(
    `Editor credential hash updated successfully using ${algorithm}. Remove EDITOR_ACCESS_CODE from secrets after bootstrap.`
  );
} catch (error) {
  console.error("Failed to update editor credential hash", error);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
