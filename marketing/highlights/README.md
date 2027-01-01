# Instagram Highlights

Four Highlights under the profile, so a visitor who lands there gets the whole app without
scrolling. Made 2 December 2026, reworked the same day with the app's own tour art, a Settings capture
from the lead's P30 and the lead's photos; rendered by `bash tools/render-highlights.sh` from
`tools/preview-highlights.mjs`; `overview.png` shows them all.

| Highlight | Title (shown under the circle) | Cover | Stories |
| --- | --- | --- | --- |
| How it works | `Como usar` (renamed 2 Dec: "Como funciona" was cut off) | `cover-como.png` | `como-1` to `como-6` |
| Stamps | `Carimbos` | `cover-carimbos.png` | `carimbos-1` to `carimbos-4` |
| Porto Santo | `Porto Santo` | `cover-porto-santo.png` | `porto-santo-1` to `porto-santo-4` |
| Privacy | `Privacidade` | `cover-privacidade.png` | `privacidade-1` to `privacidade-4` |

The titles are Portuguese only, because there is room for one short word. Every story inside is
in both languages.

## Putting them up (phone)

A Highlight is made of stories, so each image goes up as a story first:

1. Tap **+**, then **História**, and add `como-1.jpg` to **A tua história**. Add `como-2` to
   `como-6` the same way, in order. The images already keep clear of Instagram's own bars. Two
   of them have room left for a sticker, which is what makes a story worth tapping:
   - `como-6`: a **Link** sticker to the Play listing, under "Grátis no Google Play", text
     "Google Play".
   - `carimbos-4`: a **Sondagem** (poll) sticker in the empty space low on the left:
     "Já lá foste?" with "Sim" and "Ainda não".
2. On the profile, tap **Novo** under the bio, select the six stories, **Seguinte**, name it
   `Como funciona`.
3. **Editar capa**, choose `cover-como.png` from the camera roll, keep it centred, **Concluído**.
4. The same for the other three. **Instagram puts the newest Highlight on the left** and has
   no way to drag them, so create them in reverse: *Privacidade* first, then *Porto Santo*,
   *Carimbos*, and *Como funciona* last, which lands it first. (Learnt on 2 Dec: made in the
   table's order, they came out backwards.)
5. To fix the order later: delete the Highlights that are out of place (the stories stay in
   the archive) and make them again from the archive, in the reverse order above. Adding a new
   story to a Highlight also moves it to the front, so the Friday stamp in *Carimbos* will
   pull it left of *Como funciona* each week unless *Como funciona* gets something after it.

Stories leave the story ring after 24 hours but stay in their Highlight for good. Putting all
four up on one evening is fine; followers only see a long story once.

## Keeping them current

- **Carimbos**: add each stamp of the week (the post image, shared to the story) on its Friday.
- **Porto Santo**: add new Porto Santo photos as the lead takes them.
- **Privacidade**: if the privacy policy changes, check these four stories against it the same
  day. They quote the website's own lines and must never say more than it does.
  `privacidade-1` was redrawn on 1 Jan 2027 without "Sem servidor" (T-399); the lead uploads it.
  Still to fix: `privacidade-4` shows the old Settings text, "Não há conta nem servidor", and
  `privacidade-2` says the trip is never sent, when only the route never is (D-116).
- Never use the app's stamp screen, passport or map captures in a story: all of them show a
  count (D-114). The tour art in `app/assets/tour/` has none; the tour's own captions do ("84
  sítios"), which is why the stories use the pictures and not the screens.
- `source/settings-p30.png` is the Settings screen from the P30 (2 Dec, version 15), status bar
  cropped. Capture it again if Settings changes.
