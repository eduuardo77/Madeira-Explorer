# Bruma stats inbox (D-116, T-358)

Receives the trip numbers a user chose to share, and shows you the averages.
Free on Cloudflare's free plan at Bruma's size.

## Deploy, once (about 10 minutes)

You need a Cloudflare account. Run these in `server/stats-inbox`:

```powershell
npx wrangler login
```

```powershell
npx wrangler d1 create bruma-stats
```

Copy the `database_id` it prints into `wrangler.toml`, replacing `REPLACE_WITH_DATABASE_ID`.

```powershell
npx wrangler d1 execute bruma-stats --remote --file=schema.sql
```

```powershell
npx wrangler secret put STATS_KEY
```

Type a password of your choice. This protects the stats page.

```powershell
npx wrangler deploy
```

It prints the address, like `https://bruma-stats-inbox.<you>.workers.dev`.

## Switch it on in the app

Put that address plus `/report` in `app/src/statsInbox.ts`:

```ts
export const STATS_INBOX_URL: string | null = 'https://bruma-stats-inbox.<you>.workers.dev/report';
```

Until then the question is never asked. Then update the Play Data safety form (below) and
publish a store build.

## See the numbers

Open the Worker's address in a browser. Any user name, and the password from `STATS_KEY`.

## Play Console, Data safety

Answer "Yes, the app collects data" and declare only:

- **App activity, Other actions**: collected, not shared, **optional** (users can choose), processed
  for **Analytics**, not linked to the user's identity.

Data is encrypted in transit (HTTPS). Users cannot ask for deletion of these numbers because
nothing ties them to a person; the policy says so.

## What it stores

One row per shared trip: the day it arrived (UTC) and the numbers, after checking they have
exactly the promised keys. No address, no headers, no id.
