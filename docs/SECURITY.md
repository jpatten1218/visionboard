# Security model

The board has no login and no passcode. That is a deliberate choice by its
owner: it opens straight into Today, on any device, with nothing to enter.
This document records what that costs and what still protects the data, so
the trade-off stays visible.

## What it means

**Anyone who has the app's address can read and change everything in it** —
goals, habits, wins, photos, programs. There is no "who": the app cannot tell
its owner from anyone else who opens the URL.

So the address is the secret. Treat it like one:

- Don't post it, link to it, or share a screenshot with the address bar in it.
- The app asks search engines not to index it (`robots` metadata and
  `robots.txt`), so it will not turn up in a search.
- If the address ever does get out, change it — a new Vercel project name or a
  custom domain — or put the gate back (below).

## What still protects the data

**Nothing reaches Supabase from the browser.** There is no client-side
Supabase client and no database key in the bundle. Every read and write runs
on the server, in a server action, using the service role key, which lives
only in the server environment.

**RLS denies everyone.** Every table has row-level security enabled with no
policy for the `anon` or `authenticated` roles. Even with the project's
public key, nothing can be read or written directly — the only way in is
through this app.

**Photos are private.** The storage bucket is not public; images are served
through signed URLs minted on the server that expire after an hour.

**Machine endpoints keep their own keys.** `/api/reminders` answers only to
the scheduler's `CRON_SECRET`, and `/api/health` only to `HEALTH_CHECK_KEY`.
Without those set, neither route exists.

## What is not protected

- **The app itself.** See above: the URL is the only barrier.
- **There is no per-user separation.** One board. The schema carries an
  `owner_id` column on every row so real accounts can be added later without a
  data migration, but nothing enforces it.
- **No audit trail.** Deletions are soft where it matters, but there is no
  record of who changed what, because there is no "who".

- **The board picture.** `/lock-screen` draws the North Star, the goals in focus
  and the floor as an image for the lock screen. Like every other screen it
  answers anyone who has the address. Once saved to a phone it is an
  ordinary photo: it shows on the lock screen to whoever picks the phone up,
  which is the point of it, and worth knowing.
- **The person the week is sent to.** Their name and, if given, their mobile
  number are stored with the rest of the board so a closed week can open a
  message addressed to them. Nothing is ever sent by the app itself — the
  message is handed to the phone's own Messages app, and sending it is a
  tap the owner makes.

## Putting a gate back later

Two routes, depending on how much friction is acceptable:

1. **Device-level, no typing.** Vercel's Deployment Protection, or a
   one-time link that sets a long-lived cookie, would keep strangers out
   while the owner's own devices stay signed in.
2. **Real accounts.** Turn on a Supabase auth provider (a magic link needs no
   password), backfill `owner_id`, replace the deny-all RLS policies with
   `auth.uid() = owner_id`, and swap the server client for a request-scoped
   one. No table shape changes are required.

The earlier optional passcode (`VISION_BOARD_PASSCODE`) has been removed; that
variable is no longer read and can be deleted from the deployment.
