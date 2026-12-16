/**
 * The photo post of the Play Store identity (marketing/BRAND.md §7, 16 Dec 2026): a flat colour
 * field with a two part headline, the photo below it. `PostPhoto` in the Bruma design system is the
 * same drawing; change it there and here together.
 *
 * The headline never sits on the photo. Everything is measured on a 1080 x 1350 canvas.
 */

/** The fields, by subject: the subject picks the colour, not taste. */
export const FIELDS = {
  roads: '#1f6f4a', levadas: '#12807a', places: '#1b5f8c', stamps: '#b5651d', sharing: '#5b3f9e', privacy: '#13202b',
};

/** `strong` in white, then `soft` at 72%. Ends in a full stop, as the store cards do. */
export const headline = (strong, soft = '') =>
  (soft ? `${strong} <em>${soft}.</em>` : `${strong}.`);

export const photoCard = ({ subject, title, photo, where = '', stamp = '', icon, zoom = 1 }) => {
  if (FIELDS[subject] === undefined) throw new Error(`no field for subject ${subject}`);
  return `<div class="pcard" style="--c:${FIELDS[subject]}"><div class="ptitle">${title}</div>
    <div class="pphoto"><img style="transform-origin:50% 0;transform:scale(${zoom})" src="${photo}"></div><div class="pshade"></div>
    ${stamp ? `<div class="pstamp">${stamp}</div>` : ''}<div class="pmark"><img src="${icon}">Bruma</div>
    ${where ? `<div class="pwhere">${where}</div>` : ''}</div>`;
};

export const PHOTO_CARD_CSS = `
.pcard { position: relative; width: 1080px; height: 1350px; overflow: hidden; background: var(--c); color: #fff; }
.ptitle { position: absolute; left: 86px; right: 86px; top: 92px; text-wrap: pretty; font: 800 86px/1.12 Inter, sans-serif; letter-spacing: -2.3px; }
.ptitle em { font-style: normal; opacity: .72; }
.pphoto { position: absolute; left: 0; right: 0; top: 470px; bottom: 0; overflow: hidden; }
.pphoto img { display: block; width: 100%; height: 100%; object-fit: cover; }
.pshade { position: absolute; left: 0; right: 0; bottom: 0; height: 360px; background: linear-gradient(to top, rgba(0,0,0,.72), rgba(0,0,0,0)); }
.pstamp { position: absolute; right: 72px; bottom: 150px; filter: drop-shadow(0 24px 36px rgba(0,0,0,.5)); }
.pmark { position: absolute; left: 86px; bottom: 72px; display: flex; align-items: center; gap: 18px; font: 800 40px/1.2 Inter, sans-serif; letter-spacing: -.5px; }
.pmark img { width: 64px; height: 64px; border-radius: 16px; }
.pwhere { position: absolute; right: 86px; bottom: 80px; font: 700 38px/1.3 Inter, sans-serif; }
`;
