# The stamp page on the passport's paper

**Status: waiting for the project lead's approval of this document.** Direction chosen 30 Dec 2026:
option A, *Passport paper*. No code written yet.

## Why

The page that opens from a collected stamp (`app/src/ui/TrophyCard.tsx`) is black. It was drawn for the
dark passport (T-251, 5 Oct). The passport went cream on 6 Dec (D-115) and this page was left dark as a
"reward moment". It is now the only dark thing that opens from the passport by tapping a stamp or medal,
and it is a page people come back to, not a celebration that happens once.

## What it looks like

- **Page:** the passport's cream, edge to edge. No box showing around the stamp's part of the page.
- **Behind the stamp:** a soft golden glow that fades into the cream before the medal card. No light beam.
- **Under the stamp:** a soft brown shadow in place of the lit gold pedestal.
- **Words:** the passport's dark brown, its muted brown for the date line, its deep gold for
  *33.º CARIMBO DA VIAGEM*.
- **Medal card and next stamp:** the passport's pale paper card with its fine edge. The dashed seal in
  the darker gold of the island map; *PRÓXIMO CARIMBO* and its arrow in the passport's blue.
- **Buttons:** *Ver no mapa* stays gold with dark text (D-103). *Partilhar* is a paper button with blue
  text. *Fechar* is blue, as on the passport's other sheets.
- **Entrance:** same order and timing. The glow fades in once, without the stage light's flicker.

## What does not change

The layout and sizes, shrink to fit with no scroll (T-364), the stamp's rise and float, its shine and
postmark, the locked stamps' frost, all texts, and "remove animations".

## Side effects, both intended

- *Partilhar* photographs this page, so the shared picture becomes cream too.
- D-115's sentence that the reward moments stay dark is amended for this page only. The unlock sheet and
  the new-stamp pop-up stay dark.

## Not in this work

The place's one-line fact, the new-stamp pop-up, the unlock sheet, any stamp artwork.

## Constraints

- Colours come from `album` in `theme.ts`, plus new tokens there for the glow and the shadow.
- Text stays at 5:1 on the glow at its strongest, not only on plain cream. The mockup's glow (`#FFE39A`)
  gave 4.90 for the muted brown and 4.94 for the deep gold, so the real one is slightly paler:
  `#FFE8AC` or lighter. `contrast.test.ts` holds it.
- The glow is a gradient inside its own `Svg` (Android draws a shared one black), with no SVG filter.
- Tokens nothing uses afterwards are removed (`reward.trophyWarm`).

## Approaches considered

- **A. Passport paper. Chosen by the lead.** One book with the passport; loses the stage drama.
- **B. Paper with the stamp's own colour as the glow.** Personal, but muddy behind green and purple stamps.
- **C. The unlock sheet's violet.** Keeps the drama, still clashes with the passport, looks like the paywall.

## How we know it is done

1. `npm test` and `npx tsc --noEmit` pass, with the new pairings in `contrast.test.ts`.
2. Seen on the emulator: a pale-edged stamp (Praia Formosa), a dark one (Vila Baleira), a long set with
   locked stamps, no medal, no next stamp, a short screen, and the shared picture.
3. The lead judges it on the P30.
4. Recorded as a new decision amending D-115, with its task, and the design system's note for the page.
