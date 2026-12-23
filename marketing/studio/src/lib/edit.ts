// The edit decision list: one JSON file per video in edits/<slug>.json. This schema is the
// contract between the producer (who writes the list), the templates (which draw it) and qc.py
// (which checks the result). Pure, tested under Node.
import {z} from 'zod';

const seconds = z.number().min(0);

export const Shot = z.object({
  clip: z.string().describe('Catalogue id from marketing/media/catalog.json, app:<file> for a recording in marketing/app-screens, or trip:<scene> from tools/render-trip-reel.mjs'),
  src: z.string().optional().describe('Filled in by the render script from the catalogue'),
  in: seconds,
  out: seconds,
  speed: z.number().min(0.25).max(2).default(1),
  focusX: z.number().min(0).max(1).default(0.5).describe('Horizontal crop centre, 0 left, 1 right'),
  focusY: z.number().min(0).max(1).default(0.5),
  move: z
    .object({from: z.number().min(1).max(1.3), to: z.number().min(1).max(1.3)})
    .optional()
    .describe('A gentle scale move on real footage; never used to fake motion on a still'),
  transitionIn: z.enum(['cut', 'dissolve']).default('cut'),
  gainDb: z.number().min(-60).max(12).default(-6).describe("The clip's own sound"),
  jcut: z.number().min(0).max(1.5).default(0.5).describe('Seconds of this shot\'s sound before its picture'),
});

export const TextBeat = z.object({
  at: seconds,
  dur: z.number().min(0.6),
  text: z.string().min(1),
  slot: z.enum(['hook', 'center', 'caption', 'note', 'sea', 'credit']),
  style: z.enum(['hook', 'caption', 'note', 'credit']),
  colour: z.enum(['white', 'ink']).default('white').describe('ink over light screens such as the app map'),
  shade: z.enum(['soft', 'strong']).default('soft').describe('strong behind white text over white mist'),
});

export const Bed = z.object({
  src: z.string().describe('Path under marketing/media, e.g. audio/ambient-seixal.wav'),
  gainDb: z.number().min(-60).max(6).default(-12),
  from: seconds.default(0),
});

export const Sfx = z.object({src: z.string(), at: seconds, gainDb: z.number().default(-6)});

export const Edit = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  template: z.enum(['Montage']),
  language: z.enum(['pt', 'en']),
  brief: z.string().optional().describe('Path to the approved brief'),
  shots: z.array(Shot).min(1),
  text: z.array(TextBeat).default([]),
  beds: z.array(Bed).default([]),
  sfx: z.array(Sfx).default([]),
  endCard: z.object({show: z.boolean().default(true), cta: z.string()}),
});

export type EditT = z.infer<typeof Edit>;
export type ShotT = z.infer<typeof Shot>;
