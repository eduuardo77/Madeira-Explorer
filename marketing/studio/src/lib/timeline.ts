// Where each shot sits on the timeline, in frames. Pure, tested under Node.
import {END_CARD_SECONDS, FPS} from './frame.ts';

export const DISSOLVE_FRAMES = 12;

type ShotTiming = {in: number; out: number; speed?: number; transitionIn?: 'cut' | 'dissolve'};

export type Placed = {start: number; frames: number; overlapIn: number};

// A dissolve overlaps the incoming shot with the end of the outgoing one, so it shortens the film.
export const place = (shots: ShotTiming[]): Placed[] => {
  const out: Placed[] = [];
  let cursor = 0;
  shots.forEach((s, i) => {
    const frames = Math.round(((s.out - s.in) / (s.speed ?? 1)) * FPS);
    if (frames <= 0) throw new Error(`shot ${i}: out must be after in`);
    const overlapIn = i > 0 && s.transitionIn === 'dissolve' ? Math.min(DISSOLVE_FRAMES, frames - 1) : 0;
    const start = cursor - overlapIn;
    out.push({start, frames, overlapIn});
    cursor = start + frames;
  });
  return out;
};

export const shotsEnd = (placed: Placed[]): number =>
  placed.length ? placed[placed.length - 1].start + placed[placed.length - 1].frames : 0;

export const totalFrames = (shots: ShotTiming[], endCard: boolean): number =>
  shotsEnd(place(shots)) + (endCard ? Math.round(END_CARD_SECONDS * FPS) : 0);
