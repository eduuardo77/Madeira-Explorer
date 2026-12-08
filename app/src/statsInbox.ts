/**
 * Where trip totals go when the user taps Share (D-116, T-358): our own
 * Cloudflare Worker, `server/stats-inbox/`.
 *
 * ⚠ **Null until the Worker is deployed**, and while it is null the question
 * is never asked: asking and then having nowhere to send would be a promise
 * the app cannot keep. Set it to the Worker's `/report` URL to switch it on.
 */
export const STATS_INBOX_URL: string | null = null;
