# Partner cards

A6 cards (105 x 148 mm) for counters, rooms and rental cars: front with the question, three stamps
and a QR code; back with what Bruma does, in Portuguese, English and German. Drafted 2 December
2026.

```
python tools/render-partner-cards.py      (pip install segno, once)
```

It makes one card per entry in `partners.json`:

- `card-<tag>.pdf`: two pages, front and back, 111 x 154 mm. That is A6 plus 3 mm bleed on every
  side; tell the print shop "A6, 3 mm bleed included, print both sides". Text and the QR code sit
  at least 5 mm inside the trim.
- `card-<tag>-front.png`, `card-<tag>-back.png`: previews to send a partner before printing.

`card-geral` is the card without a partner name, for events and anywhere untracked. `exemplo` is
a sample that shows where the partner's name prints; it gets previews but no PDF. Delete it once
real partners are in the list.

## How a scan is counted

The QR opens `bruma.lol/get?p=<tag>` (`site/get.html`):

- **Android:** straight on to Google Play, with `utm_source=<tag>&utm_medium=card&utm_campaign=partners`
  in Play's install referrer. Play Console, *Acquisition reports*, shows installs by source, so
  every partner's installs can be told apart.
- **iPhone:** a short note, in the phone's language, that Bruma is Android only for now. Better
  than an empty store page, and nobody is left wondering.
- **Anything else:** the page with the Google Play button.

Vercel Web Analytics counts the scans themselves (visits to `/get`), the way it counts the
website's visits.

## Adding a partner

1. Add `{ "tag": "hotel-name", "name": "Hotel Name" }` to `partners.json`. Tags are lowercase
   letters, digits and hyphens. **Never change a tag once its cards are printed**: the installs
   follow the tag.
2. Run the script, send the partner the two PNGs, print the PDF.
3. Note in the shared register who has cards, how many, and from when, so the installs can be
   read against it.

## Before the first print run

- **Scan the QR code with a phone** and check it opens Google Play. It was made by `segno` and
  checked by eye, not yet by a camera.
- **Print one at home first**, at 100% (not "fit to page"), and hold it next to an A6 to check
  the size and the colours.
- No price on the card on purpose: the launch price ends on 28 February and cards stay on
  counters for months.
