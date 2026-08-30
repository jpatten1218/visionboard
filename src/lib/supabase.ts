import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";

export const IMAGE_BUCKET = "board-images";

/** Extra attempts after the first, and how long to wait before each. */
const RETRY_DELAYS_MS = [120, 400, 1000];

const isIdempotent = (method: string) => method === "GET" || method === "HEAD";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Supabase occasionally rejects a request from its own gateway with
 * "JWT issued at future" — the short-lived internal token it mints for the
 * secret key lands a few milliseconds ahead of the clock that validates it.
 * It hits one request out of a batch at random, so the page that fires the
 * most queries in parallel is the one that breaks, and React redacts the
 * message in production, which is why it surfaced as a bare error code.
 *
 * Only two things are replayed. A 401 is rejected at the edge and never
 * reaches Postgres, so replaying it is safe whatever the method. A connection
 * that dies before any reply is replayed for reads alone, since a dropped
 * socket on a write may well mean the write landed and only the answer went
 * missing. Everything else is handed back untouched — a 500 from PostgREST is
 * a real complaint about the query, and retrying it would only bury it.
 */
async function resilientFetch(input: RequestInfo | URL, init?: RequestInit) {
  const method = (init?.method ?? "GET").toUpperCase();

  for (let attempt = 0; ; attempt++) {
    const lastChance = attempt >= RETRY_DELAYS_MS.length;

    try {
      const response = await fetch(input, init);
      if (response.status !== 401 || lastChance) return response;
      // Drain the rejected body so the connection is released rather than
      // held open by a response nobody will ever read.
      await response.body?.cancel();
    } catch (error) {
      if (lastChance || !isIdempotent(method)) throw error;
    }

    await sleep(RETRY_DELAYS_MS[attempt]);
  }
}

/**
 * The board has no login yet, so nothing reaches Supabase from the browser —
 * every read and write goes through a server action holding the service role
 * key, and RLS denies the anon role outright. See `docs/SECURITY.md`.
 */
export function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing Supabase credentials. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: resilientFetch },
  });
}
