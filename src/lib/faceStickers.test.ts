import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stickerPosition, validOutline, ovalOutline } from './faceStickers';
test('stickers can be placed at different dashboard locations, not a fixed slot', () => {
  const first = stickerPosition(150, 200, 1000, 1000, 120);
  const second = stickerPosition(800, 700, 1000, 1000, 120);
  assert.deepEqual(first, { x: .15, y: .2 });
  assert.deepEqual(second, { x: .8, y: .7 });
});
test('dragging keeps stickers inside the dashboard', () => {
  assert.deepEqual(stickerPosition(-200, 3000, 1000, 1000, 100), { x: .072, y: .928 });
});
test('custom face cutouts must enclose an area', () => {
  assert.equal(validOutline([{ x: 1, y: 1 }, { x: 20, y: 20 }]), false);
  assert.equal(validOutline(ovalOutline()), true);
});
