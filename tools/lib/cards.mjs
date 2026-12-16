/**
 * The cards of the Play Store identity (marketing/BRAND.md §7, 16 Dec 2026), shared by every
 * generator of posts, carousels and Stories so none can drift: a flat colour field with a two part
 * headline, and the photo, the words or the list that goes with it.
 *
 * The Bruma design system holds the same drawings (`PostPhoto`, `PostText`, `CarouselList`,
 * `EndCard`); change them there and here together.
 *
 * Measured on a canvas 1080 wide. 1350 tall by default; the page adds the class `tall` to <html>
 * for 1920, where the words move clear of the buttons TikTok and Stories draw over the picture.
 */

/** The fields, by subject: the subject picks the colour, not taste. */
export const FIELDS = {
  roads: '#1f6f4a', levadas: '#12807a', places: '#1b5f8c', stamps: '#b5651d', sharing: '#5b3f9e', privacy: '#13202b',
};

const field = (subject) => {
  if (FIELDS[subject] === undefined) throw new Error(`no field for subject ${subject}`);
  return `style="--c:${FIELDS[subject]}"`;
};

/** `strong` in white, then `soft` at 72%. Ends in a full stop, as the store cards do. */
export const headline = (strong, soft = '') =>
  (soft ? `${strong} <em>${soft}.</em>` : `${strong}.`);

const mark = (icon) => `<div class="pmark"><img src="${icon}">Bruma</div>`;
const corner = (text) => (text ? `<div class="pwhere">${text}</div>` : '');

/**
 * A photo under its headline. `high` is the taller field, for a headline of four lines or one with
 * an explanation (`line`) under it; give every photo card of one carousel the same field.
 */
export const photoCard = ({ subject, title, photo, line = '', where = '', stamp = '', icon, zoom = 1, high = false }) =>
  `<div class="pcard${high ? ' high' : ''}" ${field(subject)}><div class="phead"><div class="ptitle">${title}</div>
    ${line ? `<div class="pline">${line}</div>` : ''}</div>
    <div class="pphoto"><img style="transform-origin:50% 0;transform:scale(${zoom})" src="${photo}"></div><div class="pshade"></div>
    ${stamp ? `<div class="pstamp">${stamp}</div>` : ''}${mark(icon)}${corner(where)}</div>`;

/** Words only: the colour fills the canvas. `lines` are paragraphs, `note` the small last one. */
export const textCard = ({ subject, title, lines = [], note = '', icon }) =>
  `<div class="pcard" ${field(subject)}><div class="pwords"><div class="pbig">${title}</div>
    ${lines.map((l) => `<p>${l}</p>`).join('')}${note ? `<p class="pnote">${note}</p>` : ''}</div>${mark(icon)}</div>`;

/** A carousel's cover that lists what follows. The numbers are the order, never a total. */
export const listCard = ({ subject, title, items, icon, swipe = 'Desliza' }) =>
  `<div class="pcard" ${field(subject)}><div class="phead"><div class="ptitle">${title}</div></div>
    <ol class="plist">${items.map((i) => `<li>${i}</li>`).join('')}</ol>${mark(icon)}${corner(swipe)}</div>`;

/** The fixed words: the line and where to get it (BRAND.md §1 and §6). Never reworded. */
export const END = {
  pt: ['Cada caminho que fazes, no teu mapa.', 'Mapa grátis no Google Play, para Android.<br>Link na bio.'],
  en: ['Every road you take, on your map.', 'Free map on Google Play, Android.<br>Link in bio.'],
};

/** The last slide, always on the green field. */
export const endCard = ({ icon, lang = 'pt' }) =>
  `<div class="pcard" ${field('roads')}><div class="pend"><img src="${icon}"><div class="pbrand">Bruma</div>
    <div class="pclaim">${END[lang][0]}</div><div class="pcta">${END[lang][1]}</div></div></div>`;

export const CARD_FONTS =
  'https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800&display=block';

export const CARD_CSS = `
.pcard { --h: 1350px; --field: 470px; --top: 92px; --bot: 72px; --right: 86px;
  position: relative; width: 1080px; height: var(--h); overflow: hidden; background: var(--c); color: #fff; font-family: Inter, sans-serif; }
.pcard.high { --field: 580px; }
.tall .pcard { --h: 1920px; --field: 660px; --top: 240px; --bot: 440px; --right: 180px; }
.tall .pcard.high { --field: 760px; }
.pcard em { font-style: normal; opacity: .72; }
.phead { position: absolute; left: 86px; right: 86px; top: var(--top); }
.ptitle { text-wrap: pretty; font: 800 86px/1.12 Inter, sans-serif; letter-spacing: -2.3px; }
.pline { margin-top: 28px; text-wrap: pretty; font: 600 38px/1.35 Inter, sans-serif; }
.pphoto { position: absolute; left: 0; right: 0; top: var(--field); bottom: 0; overflow: hidden; }
.pphoto img { display: block; width: 100%; height: 100%; object-fit: cover; }
.pshade { position: absolute; left: 0; right: 0; bottom: 0; height: calc(var(--bot) + 288px); background: linear-gradient(to top, rgba(0,0,0,.72), rgba(0,0,0,0)); }
.tall .pshade { background: linear-gradient(to top, rgba(0,0,0,.72), rgba(0,0,0,.6) 70%, rgba(0,0,0,0)); }
.pstamp { position: absolute; right: 72px; bottom: calc(var(--bot) + 78px); filter: drop-shadow(0 24px 36px rgba(0,0,0,.5)); }
.pmark { position: absolute; left: 86px; bottom: var(--bot); display: flex; align-items: center; gap: 18px; font: 800 40px/1.2 Inter, sans-serif; letter-spacing: -.5px; }
.pmark img { width: 64px; height: 64px; border-radius: 16px; }
.pwhere { position: absolute; right: var(--right); bottom: calc(var(--bot) + 8px); font: 700 38px/1.3 Inter, sans-serif; }
.pwords { position: absolute; left: 86px; right: var(--right); top: 0; bottom: var(--bot); display: flex; flex-direction: column; justify-content: center; }
.pbig { margin-bottom: 14px; text-wrap: pretty; font: 800 92px/1.08 Inter, sans-serif; letter-spacing: -2.4px; }
.pwords p { margin-top: 30px; font: 600 42px/1.4 Inter, sans-serif; text-wrap: pretty; }
.pwords .pnote { margin-top: 44px; font-size: 34px; opacity: .72; }
.plist { position: absolute; left: 86px; right: var(--right); bottom: calc(var(--bot) + 118px); margin: 0; padding: 0; list-style: none; counter-reset: n; }
.plist li { counter-increment: n; display: flex; align-items: center; gap: 24px; padding: 15px 0; border-top: 2px solid rgba(255,255,255,.22); font: 700 44px/1.2 Inter, sans-serif; }
.plist li::before { content: counter(n); flex: none; width: 62px; height: 62px; border-radius: 31px; background: rgba(255,255,255,.16); font: 800 34px/62px Inter, sans-serif; text-align: center; }
.pend { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 0 110px; }
.pend img { width: 260px; height: 260px; border-radius: 60px; }
.pbrand { margin-top: 46px; font: 800 110px/1.1 Inter, sans-serif; letter-spacing: -3px; }
.pclaim { margin-top: 26px; text-wrap: balance; font: 700 48px/1.25 Inter, sans-serif; }
.pcta { margin-top: 60px; font: 600 34px/1.4 Inter, sans-serif; color: #f5c542; }
`;
