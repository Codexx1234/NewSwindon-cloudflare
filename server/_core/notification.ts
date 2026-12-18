import { logger } from "./logger";

/**
 * Notification adapter placeholder. It intentionally does not log the message
 * body because administrative notifications can contain private information.
 */
export type NotificationPayload = {
  title: string;
  content: string;
};

export async function notifyOwner(
  payload: NotificationPayload
): Promise<boolean> {
  logger.info(
    {
      titleLength: payload.title.length,
      contentLength: payload.content.length,
    },
    "Owner notification requested; no external notification provider is configured"
  );
  return false;
}
