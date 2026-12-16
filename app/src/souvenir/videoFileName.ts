/**
 * The trip video's file name in the gallery: the app and the destination,
 * **no dates** (T-369, D-119: a name that says when says when someone was
 * away). Two trips' files share it; the gallery numbers the second, and a
 * trip's own second save replaces its first by address (`Gallery.kt`), not by
 * name.
 *
 * Pure.
 */

import { APP_NAME } from '../brand.ts';

export function videoFileName(destination: string): string {
  return `${[APP_NAME, destination].filter((part) => part !== '').join(' ')}.mp4`.replace(/[\\/:*?"<>|]/g, '');
}
