/**
 * Where trip totals go when the user taps Share (D-116, T-358): our own
 * Cloudflare Worker, `server/stats-inbox/`, deployed 2026-12-08.
 *
 * ⚠ While this is null the question is never asked: asking and then having
 * nowhere to send would be a promise the app cannot keep. Set it back to null
 * to switch the question off without a code change anywhere else.
 */
export const STATS_INBOX_URL: string | null = 'https://bruma-stats-inbox.slimiedu.workers.dev/report';
