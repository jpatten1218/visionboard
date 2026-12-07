import "server-only";

import { sendNotification } from "web-push";

import type { Reminder } from "@/lib/reminders";

/**
 * Reminders are optional. Without both keys the setting says so and nothing
 * is ever sent — the same shape as the Strava integration.
 *
 * Generate a pair with `npx web-push generate-vapid-keys`.
 */
export function pushConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

export type StoredSubscription = { endpoint: string; p256dh: string; auth: string };

/**
 * Sends one notification. Returns false when the push service says the
 * subscription is gone, so the caller can forget it; throws on anything else.
 */
export async function sendPush(
  subscription: StoredSubscription,
  reminder: Reminder,
  origin: string,
): Promise<boolean> {
  try {
    await sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth },
      },
      JSON.stringify(reminder),
      {
        vapidDetails: {
          // The push service wants a way to reach whoever runs the sender;
          // the deployment's own address is that, with no personal detail.
          subject: origin,
          publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
          privateKey: process.env.VAPID_PRIVATE_KEY!,
        },
        // Worth nothing tomorrow: if it cannot be delivered tonight, drop it.
        TTL: 60 * 60 * 3,
      },
    );
    return true;
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) return false;
    throw error;
  }
}
