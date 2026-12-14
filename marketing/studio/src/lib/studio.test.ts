import {test} from 'node:test';
import assert from 'node:assert/strict';
import {H, SAFE_BOX, SLOTS, W, inside} from './frame.ts';
import {place, totalFrames} from './timeline.ts';
import {Edit} from './edit.ts';

test('every text slot sits inside the safe zone', () => {
  for (const [name, box] of Object.entries(SLOTS)) assert.ok(inside(box, SAFE_BOX), name);
});

test('the safe zone matches the published margins at 1080x1920', () => {
  assert.equal(W, 1080);
  assert.equal(H, 1920);
  assert.deepEqual(SAFE_BOX, {x: 65, y: 270, w: 895, h: 980});
});

test('cuts butt shots together; a dissolve overlaps them', () => {
  const cut = place([{in: 0, out: 2}, {in: 5, out: 6}]);
  assert.deepEqual(cut, [{start: 0, frames: 60, overlapIn: 0}, {start: 60, frames: 30, overlapIn: 0}]);
  const dis = place([{in: 0, out: 2}, {in: 5, out: 6, transitionIn: 'dissolve'}]);
  assert.equal(dis[1].start, 48);
});

test('slow motion lengthens a shot', () => {
  assert.equal(place([{in: 0, out: 2, speed: 0.5}])[0].frames, 120);
});

test('the end card adds 1.2 s', () => {
  assert.equal(totalFrames([{in: 0, out: 1}], true), 30 + 36);
});

test('an edit list fills its defaults', () => {
  const e = Edit.parse({
    slug: 'x', template: 'Montage', language: 'pt',
    shots: [{clip: 'iph-1', in: 0, out: 2}],
    endCard: {cta: 'Mapa grátis no Google Play'},
  });
  assert.equal(e.shots[0].jcut, 0.5);
  assert.equal(e.endCard.show, true);
});
