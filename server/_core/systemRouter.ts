import { z } from "zod";
import { notifyOwner } from "./notification";
import { adminProcedure, publicProcedure, router } from "./trpc";
import * as db from "../db";

export const systemRouter = router({
  health: publicProcedure
    .input(
      z.object({
        timestamp: z.number().min(0, "timestamp cannot be negative"),
      })
    )
    .query(() => ({
      ok: true,
    })),

  status: adminProcedure.query(async () => {
    let database: "ok" | "unavailable" = "ok";
    try {
      await db.checkDatabaseHealth();
    } catch {
      database = "unavailable";
    }

    return {
      database,
      checkedAt: new Date().toISOString(),
    };
  }),

  notifyOwner: adminProcedure
    .input(
      z.object({
        title: z.string().trim().min(1, "title is required").max(160),
        content: z.string().trim().min(1, "content is required").max(4_000),
      })
    )
    .mutation(async ({ input }) => {
      const delivered = await notifyOwner(input);
      return {
        success: delivered,
      } as const;
    }),
});
