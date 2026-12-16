# Prompts for Claude Code

Run from the repository root. One phase a session. Start each with `/clear`.

## Phase 1: plan, no code

```
Read docs/tripvideo/SPEC.md and look at docs/tripvideo/reference/approved-frames.jpg and
real-terrain-proof.jpg. I approved this look: it supersedes T-368 and changes parts of D-112.
Follow CLAUDE.md. Read the Bruma design system's TripVideo component first.

Do not write app code yet. Check the spec against the code as it is today and tell me where it is
wrong. Then open a task and a Provisional decision with the next free numbers, and give me a plan in
small steps. Ask me the four decisions in the spec, one at a time, with your recommendation.
```

## Phase 2: the look, in the browser

```
Build the TripVideo look from docs/tripvideo/SPEC.md: dark sea, mist cleared by the road, glowing
route, and the orbit camera. Work in renderer.js, videoPalette.ts, videoCamera.ts and videoJob.ts,
with the timing in pure tested modules. Use docs/tripvideo/prototype as a reference, not as code to
paste. No new words on screen yet.

Run the real renderer.js in a desktop browser with a job built by buildVideoJob from a synthetic trip.
Show me one contact sheet of the six scenes beside approved-frames.jpg and stop. Do not build an APK.
```

## Phase 3: words, privacy, every kind of trip

```
Add the TripVideo overlay: Inter, the words in three languages, stamps from stampArt, the safe area,
no dates anywhere including the file name, and all the map credits. Add the privacy tests in the spec,
the mist hole included. Then run every trip type listed in the spec and show me one contact sheet each
for the two that look worst. Say which ones you changed the camera for, and why.
```

## Phase 4: the phone

```
Make a field build for the P30 following HANDOFF.md. Ask me before installing. Measure preview
smoothness, export time and APK size, compare with T-367's numbers, and fix what is slower.
Do not make a store build: D-118 is still open.
```
