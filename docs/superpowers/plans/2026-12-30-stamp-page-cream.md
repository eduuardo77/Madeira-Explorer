# Stamp page on the passport's paper: build plan

**Goal:** the page a collected stamp opens (T-397) uses the passport's cream with a golden glow.
**Spec:** `docs/superpowers/specs/2026-12-30-stamp-page-cream-design.md`, approved 30 Dec 2026.
**How:** built in one session by one writer (the lead: "Approve and build").

**Constraints:** text 5:1 on the glow at its strongest; colours from `theme.ts`; gradients defined inside
the `Svg` that uses them; no SVG filter; no change to layout, sizes, texts or timing.

**Review focus:** palest stamp borders on the glow; a page edge showing around the photographed part;
locked and long medal sets; no medal and no next stamp; a short screen.

1. **Colours.** `contrast.test.ts`, failing first: `album.text`, `textMuted`, `goldInk` at 5:1 on
   `album.glow`; the uncollected border still at 3:1 on `album.surface` (already held). Then `theme.ts`:
   `album.glow` `#FFE8AC`, `album.shadow` `#5A431A`; remove `reward.trophyWarm`.
2. **`TrophyCard.tsx`.** Ground and glow, shadow, inks, cards, buttons, one fade for the light.
   The photographed view keeps an opaque cream ground of its own.
3. **Verify.** `npm test`, `npx tsc --noEmit`; the emulator, with the spec's cases.
4. **Record.** D-121 (amends D-115), T-397, HANDOFF; commit, push.
5. **P30.** Field build from a clean tree, database backed up first, smoke test. The lead judges.
